import { API_URLS, HTTP_STATUS } from "../../constants"
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
  CopyObjectCommand,
  ListObjectsV2Command,
  HeadBucketCommand,
  CreateBucketCommand,
  DeleteBucketCommand,
  CreateMultipartUploadCommand,
  UploadPartCommand,
  CompleteMultipartUploadCommand,
  AbortMultipartUploadCommand,
} from "@aws-sdk/client-s3"
import type { GetObjectCommandOutput } from "@aws-sdk/client-s3"

const RUSTFS_URL = API_URLS.rustFs
const RUSTFS_PUBLIC_URL = Bun.env.RUSTFS_PUBLIC_URL || ""
const RUSTFS_REGION = Bun.env.RUSTFS_REGION
const RUSTFS_ACCESS_KEY = Bun.env.RUSTFS_ACCESS_KEY
const RUSTFS_SECRET_KEY = Bun.env.RUSTFS_SECRET_KEY
export const PUBLIC_BUCKET = Bun.env.RUSTFS_PUBLIC_BUCKET!
export const ENCRYPTED_BUCKET = Bun.env.RUSTFS_ENCRYPTED_BUCKET

if (!RUSTFS_URL || !RUSTFS_REGION || !RUSTFS_ACCESS_KEY || !RUSTFS_SECRET_KEY || !PUBLIC_BUCKET) {
  const missing = [!RUSTFS_URL && "RUSTFS_URL", !RUSTFS_REGION && "RUSTFS_REGION", !RUSTFS_ACCESS_KEY && "RUSTFS_ACCESS_KEY", !RUSTFS_SECRET_KEY && "RUSTFS_SECRET_KEY", !PUBLIC_BUCKET && "RUSTFS_PUBLIC_BUCKET"].filter(Boolean)
  throw new Error(`Missing required RustFS environment variable(s): ${missing.join(", ")}`)
}

export const s3Client = new S3Client({
  endpoint: RUSTFS_URL,
  region: RUSTFS_REGION,
  credentials: {
    accessKeyId: RUSTFS_ACCESS_KEY,
    secretAccessKey: RUSTFS_SECRET_KEY,
  },
  forcePathStyle: true,
  maxAttempts: 5,
})

let bucketChecked = false

export async function ensurePublicBucketExists(): Promise<void> {
  if (bucketChecked) return
  try {
    await s3Client.send(new HeadBucketCommand({ Bucket: PUBLIC_BUCKET }))
    bucketChecked = true
  } catch (err) {
    const s3Err = err as {
      name?: string
      $metadata?: { httpStatusCode?: number }
      message?: string
    }
    if (s3Err?.name === "NotFound" || s3Err?.$metadata?.httpStatusCode === HTTP_STATUS.NOT_FOUND) {
      try {
        await s3Client.send(new CreateBucketCommand({ Bucket: PUBLIC_BUCKET }))
        bucketChecked = true
      } catch (createErr) {
        console.warn(`[RustFS] Warning creating bucket ${PUBLIC_BUCKET}:`, createErr)
      }
    } else {
      // If error is other (e.g. connection refused in offline testing), log softly
      console.warn(`[RustFS] S3 HeadBucket info for ${PUBLIC_BUCKET}:`, s3Err?.message || err)
    }
  }
}

export async function uploadPublicAsset(params: { key: string; body: Uint8Array | Buffer; contentType: string }): Promise<{ key: string; publicUrl: string }> {
  await ensurePublicBucketExists()

  await s3Client.send(
    new PutObjectCommand({
      Bucket: PUBLIC_BUCKET,
      Key: params.key,
      Body: params.body,
      ContentType: params.contentType,
    })
  )

  return {
    key: params.key,
    publicUrl: `/public/${params.key}`,
  }
}

export async function getPublicAsset(key: string): Promise<{
  body: GetObjectCommandOutput["Body"]
  contentType?: string
  contentLength?: number
} | null> {
  try {
    const response = await s3Client.send(
      new GetObjectCommand({
        Bucket: PUBLIC_BUCKET,
        Key: key,
      })
    )

    return {
      body: response.Body,
      contentType: response.ContentType || "application/octet-stream",
      contentLength: response.ContentLength,
    }
  } catch (err) {
    const s3Err = err as {
      name?: string
      $metadata?: { httpStatusCode?: number }
    }
    if (s3Err?.name === "NoSuchKey" || s3Err?.$metadata?.httpStatusCode === HTTP_STATUS.NOT_FOUND) {
      return null
    }
    return null
  }
}

export function extractS3Key(urlOrKey: string | null | undefined): string | null {
  if (!urlOrKey || typeof urlOrKey !== "string") return null
  const clean = urlOrKey.replace(/^(?:https?:\/\/[^/]+)?\/public\//, "").replace(/^\/+/, "")
  return clean.startsWith("users/") ? clean : null
}

export async function deletePublicAsset(urlOrKey: string): Promise<boolean> {
  const key = extractS3Key(urlOrKey) || urlOrKey
  try {
    await s3Client.send(
      new DeleteObjectCommand({
        Bucket: PUBLIC_BUCKET,
        Key: key,
      })
    )
    return true
  } catch (err) {
    console.error(`[RustFS] Failed to delete object ${key}:`, err)
    return false
  }
}

// ============================================================================
// Per-Library Private Bucket Helpers (Borealis Media Libraries)
// ============================================================================

export function buildLibraryBucketName(slug: string, id: string): string {
  const cleanSlug = slug
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32)
  const shortId = id.replace(/[^a-z0-9]/gi, "").toLowerCase().slice(0, 12)
  return `borealis-${cleanSlug || "lib"}-${shortId}`.slice(0, 63)
}

const knownBuckets = new Set<string>()

export async function ensurePrivateBucketExists(bucket: string): Promise<void> {
  if (knownBuckets.has(bucket)) return
  try {
    await s3Client.send(new HeadBucketCommand({ Bucket: bucket }))
    knownBuckets.add(bucket)
  } catch (err) {
    const s3Err = err as { name?: string; $metadata?: { httpStatusCode?: number } }
    if (s3Err?.name === "NotFound" || s3Err?.$metadata?.httpStatusCode === HTTP_STATUS.NOT_FOUND) {
      await s3Client.send(new CreateBucketCommand({ Bucket: bucket }))
      knownBuckets.add(bucket)
    } else {
      throw err
    }
  }
}

export async function deleteBucketAndContents(bucket: string): Promise<void> {
  try {
    let continuationToken: string | undefined
    do {
      const listed = await s3Client.send(
        new ListObjectsV2Command({
          Bucket: bucket,
          ContinuationToken: continuationToken,
        })
      )
      const keys = (listed.Contents ?? []).map((o) => o.Key).filter((k): k is string => Boolean(k))
      if (keys.length > 0) {
        await s3Client.send(
          new DeleteObjectsCommand({
            Bucket: bucket,
            Delete: { Objects: keys.map((Key) => ({ Key })) },
          })
        )
      }
      continuationToken = listed.IsTruncated ? listed.NextContinuationToken : undefined
    } while (continuationToken)

    await s3Client.send(new DeleteBucketCommand({ Bucket: bucket }))
  } catch (err) {
    console.warn(`[RustFS] Warning deleting bucket ${bucket}:`, err)
  }
}

export interface RustFsObjectInfo {
  key: string
  size: number
  lastModifiedMs: number
  etag?: string
}

export async function listBucketObjects(bucket: string, prefix?: string): Promise<RustFsObjectInfo[]> {
  await ensurePrivateBucketExists(bucket)
  const results: RustFsObjectInfo[] = []
  let continuationToken: string | undefined
  do {
    const listed = await s3Client.send(
      new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: prefix,
        ContinuationToken: continuationToken,
      })
    )
    for (const item of listed.Contents ?? []) {
      if (!item.Key || item.Key.endsWith("/")) continue
      results.push({
        key: item.Key,
        size: Number(item.Size ?? 0),
        lastModifiedMs: item.LastModified ? item.LastModified.getTime() : Date.now(),
        etag: item.ETag,
      })
    }
    continuationToken = listed.IsTruncated ? listed.NextContinuationToken : undefined
  } while (continuationToken)
  return results
}

const MULTIPART_CHUNK_SIZE = 16 * 1024 * 1024 // 16 MB parts

async function uploadMultipartStream(params: {
  bucket: string
  key: string
  contentType: string
  stream: ReadableStream<Uint8Array>
}): Promise<void> {
  const created = await s3Client.send(
    new CreateMultipartUploadCommand({
      Bucket: params.bucket,
      Key: params.key,
      ContentType: params.contentType,
    })
  )
  const uploadId = created.UploadId
  if (!uploadId) throw new Error("Failed to initiate S3 multipart upload")

  const parts: Array<{ ETag: string; PartNumber: number }> = []
  let partNumber = 1
  const reader = params.stream.getReader()
  let pending: Uint8Array[] = []
  let pendingBytes = 0

  const flushPart = async (data: Uint8Array) => {
    const res = await s3Client.send(
      new UploadPartCommand({
        Bucket: params.bucket,
        Key: params.key,
        UploadId: uploadId,
        PartNumber: partNumber,
        Body: data,
        ContentLength: data.byteLength,
      })
    )
    if (!res.ETag) throw new Error(`Missing ETag for part ${partNumber}`)
    parts.push({ ETag: res.ETag, PartNumber: partNumber })
    partNumber++
  }

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (value && value.byteLength > 0) {
        pending.push(value)
        pendingBytes += value.byteLength
      }

      while (pendingBytes >= MULTIPART_CHUNK_SIZE) {
        const merged = Buffer.concat(pending)
        const chunk = merged.subarray(0, MULTIPART_CHUNK_SIZE)
        const rest = merged.subarray(MULTIPART_CHUNK_SIZE)
        pending = rest.byteLength > 0 ? [rest] : []
        pendingBytes = rest.byteLength
        await flushPart(chunk)
      }

      if (done) break
    }

    if (pendingBytes > 0) {
      await flushPart(Buffer.concat(pending))
    }

    await s3Client.send(
      new CompleteMultipartUploadCommand({
        Bucket: params.bucket,
        Key: params.key,
        UploadId: uploadId,
        MultipartUpload: { Parts: parts },
      })
    )
  } catch (err) {
    await s3Client
      .send(
        new AbortMultipartUploadCommand({
          Bucket: params.bucket,
          Key: params.key,
          UploadId: uploadId,
        })
      )
      .catch(() => {})
    throw err
  }
}

export async function putBucketObject(params: {
  bucket: string
  key: string
  body: Uint8Array | Buffer | ReadableStream
  contentType: string
  contentLength?: number
}): Promise<void> {
  await ensurePrivateBucketExists(params.bucket)

  if (params.body instanceof ReadableStream && (params.contentLength === undefined || params.contentLength > MULTIPART_CHUNK_SIZE)) {
    await uploadMultipartStream({
      bucket: params.bucket,
      key: params.key,
      contentType: params.contentType,
      stream: params.body as ReadableStream<Uint8Array>,
    })
    return
  }

  const payload =
    params.body instanceof ReadableStream
      ? await Bun.readableStreamToBytes(params.body)
      : params.body

  if (payload.byteLength > MULTIPART_CHUNK_SIZE) {
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(payload)
        controller.close()
      },
    })
    await uploadMultipartStream({
      bucket: params.bucket,
      key: params.key,
      contentType: params.contentType,
      stream,
    })
    return
  }

  const client = new Bun.S3Client({
    endpoint: RUSTFS_URL!,
    region: RUSTFS_REGION!,
    accessKeyId: RUSTFS_ACCESS_KEY!,
    secretAccessKey: RUSTFS_SECRET_KEY!,
    bucket: params.bucket,
  })
  await client.write(params.key, payload, { type: params.contentType })
}

export async function deleteBucketObject(bucket: string, key: string): Promise<void> {
  await s3Client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }))
}

export async function moveBucketObject(bucket: string, oldKey: string, newKey: string): Promise<void> {
  if (oldKey === newKey) return
  const encodedSource = `${bucket}/${oldKey.split("/").map(encodeURIComponent).join("/")}`
  await s3Client.send(
    new CopyObjectCommand({
      Bucket: bucket,
      CopySource: encodedSource,
      Key: newKey,
    })
  )
  await s3Client.send(new DeleteObjectCommand({ Bucket: bucket, Key: oldKey }))
}

export async function headBucketObject(bucket: string, key: string): Promise<{
  contentType: string
  contentLength: number
  lastModifiedMs: number
} | null> {
  try {
    const res = await s3Client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }))
    return {
      contentType: res.ContentType || "application/octet-stream",
      contentLength: Number(res.ContentLength ?? 0),
      lastModifiedMs: res.LastModified ? res.LastModified.getTime() : Date.now(),
    }
  } catch {
    return null
  }
}

export async function getBucketObject(params: {
  bucket: string
  key: string
  range?: string
}): Promise<{
  body: GetObjectCommandOutput["Body"]
  contentType: string
  contentLength?: number
  contentRange?: string
  acceptRanges?: string
} | null> {
  try {
    const res = await s3Client.send(
      new GetObjectCommand({
        Bucket: params.bucket,
        Key: params.key,
        Range: params.range,
      })
    )
    return {
      body: res.Body,
      contentType: res.ContentType || "application/octet-stream",
      contentLength: res.ContentLength !== undefined ? Number(res.ContentLength) : undefined,
      contentRange: res.ContentRange,
      acceptRanges: res.AcceptRanges || "bytes",
    }
  } catch {
    return null
  }
}

export function getPresignedBucketUrl(params: {
  bucket: string
  key: string
  expiresInSec?: number
  forBrowser?: boolean
  method?: "GET" | "PUT"
  contentType?: string
}): string {
  const endpoint = params.forBrowser && RUSTFS_PUBLIC_URL ? RUSTFS_PUBLIC_URL : RUSTFS_URL!
  const client = new Bun.S3Client({
    endpoint,
    region: RUSTFS_REGION!,
    accessKeyId: RUSTFS_ACCESS_KEY!,
    secretAccessKey: RUSTFS_SECRET_KEY!,
    bucket: params.bucket,
  })
  return client.presign(params.key, {
    expiresIn: params.expiresInSec ?? 3600,
    ...(params.method ? { method: params.method } : {}),
    ...(params.contentType ? { type: params.contentType } : {}),
  })
}

export function hasPublicRustFsUrl(): boolean {
  return Boolean(RUSTFS_PUBLIC_URL)
}
