import path from "node:path"
import { prisma } from "@NamelessLiberty/db"
import {
  buildLibraryBucketName,
  ensurePrivateBucketExists,
  getBucketObject,
  getPresignedBucketUrl,
  listBucketObjects,
  putBucketObject,
} from "../../../core/utils/s3"
import { extractEpubMetadata } from "./library.epub"
import { defaultMediaParser, discoverSidecarSubtitles, isBookFile, isVideoFile, type LibraryMediaKind } from "./library.parser"
import { probeBookFile, probeMediaFile, type ProbedSubtitleTrack } from "./library.prober"
import { defaultBorealisMatcher } from "./library.matcher"
import { wsHub } from "../../../core/ws/ws.serv"

export interface LibraryScanResult {
  libraryId: string
  scannedFiles: number
  addedFiles: number
  updatedFiles: number
  removedFiles: number
  errors: string[]
}

function resolveItemFolderPath(objectKey: string, libraryType: LibraryMediaKind): string {
  if (libraryType === "BOOK") {
    // Each book file (.epub/.pdf) is its own item; folder prefix is preserved in objectKey
    return objectKey
  }
  const segments = objectKey.split("/").filter(Boolean)
  if (libraryType === "MOVIE") {
    return segments.length >= 2 && segments[0] ? segments[0] : objectKey
  }
  return segments.length >= 2 && segments[0] ? segments[0] : objectKey
}

export async function scanMediaLibrary(libraryId: string): Promise<LibraryScanResult> {
  const startedAt = Date.now()
  const library = await prisma.orm.public.MediaLibrary.where({ id: libraryId }).first()
  if (!library) {
    throw new Error(`MediaLibrary ${libraryId} not found`)
  }

  const bucketName = library.bucketName || buildLibraryBucketName(library.slug, library.id)
  if (!library.bucketName) {
    await ensurePrivateBucketExists(bucketName)
    await prisma.orm.public.MediaLibrary.where({ id: libraryId }).update({ bucketName })
  }

  console.info(`[BorealisLibrary:Scan] Starting RustFS scan for "${library.name}" (${library.type}, id=${libraryId}) bucket="${bucketName}"`)

  await prisma.orm.public.MediaLibrary.where({ id: libraryId }).update({
    scanStatus: "SCANNING",
    lastScanError: null,
  })

  wsHub.broadcast("borealis:library:scan", { libraryId, status: "SCANNING" })

  const result: LibraryScanResult = {
    libraryId,
    scannedFiles: 0,
    addedFiles: 0,
    updatedFiles: 0,
    removedFiles: 0,
    errors: [],
  }

  try {
    const seenFilePaths = new Set<string>()
    const existingFiles = await prisma.orm.public.MediaFile.where({ libraryId })
      .select("id", "filePath", "fileSize", "mtimeMs", "itemId")
      .all()
    const existingByPath = new Map(existingFiles.map((f) => [f.filePath, f]))

    const objects = await listBucketObjects(bucketName)
    const filesByDir = new Map<string, string[]>()
    const mediaObjects: typeof objects = []

    for (const obj of objects) {
      if (obj.key.startsWith(".iris-covers/")) continue
      const dir = path.posix.dirname(obj.key)
      const list = filesByDir.get(dir) ?? []
      list.push(obj.key)
      filesByDir.set(dir, list)

      if (library.type === "BOOK" ? isBookFile(obj.key) : isVideoFile(obj.key)) {
        mediaObjects.push(obj)
      }
    }

    console.info(`[BorealisLibrary:Scan] Bucket "${bucketName}": found ${mediaObjects.length} media object(s) out of ${objects.length} total`)

    for (const obj of mediaObjects) {
      const objectKey = obj.key
      result.scannedFiles++
      seenFilePaths.add(objectKey)

      try {
        const fileSize = BigInt(obj.size)
        const mtimeMs = BigInt(Math.trunc(obj.lastModifiedMs))
        const existing = existingByPath.get(objectKey)

        const parsed = defaultMediaParser.parseFile(`/${objectKey}`, "/", library.type)
        const folderPath = resolveItemFolderPath(objectKey, library.type)

        // Ensure MediaLibraryItem exists
        let item = await prisma.orm.public.MediaLibraryItem.where({
          libraryId,
          folderPath,
        }).first()

        if (!item) {
          const match =
            library.type === "BOOK"
              ? null
              : await defaultBorealisMatcher.match({
                  title: parsed.title,
                  year: parsed.year,
                  externalIds: parsed.externalIds,
                  libraryType: library.type,
                })
          console.info(
            `[BorealisLibrary:Scan] Created item "${parsed.title}" (${parsed.year ?? "?"}) -> ${
              match
                ? `matched ${match.mediaType}#${match.animeId ?? match.tvId ?? match.movieId ?? match.bookId} ("${match.title}", score=${match.score.toFixed(2)})`
                : library.type === "BOOK"
                  ? "book (manual match only)"
                  : "unmatched"
            }`
          )

          item = await prisma.orm.public.MediaLibraryItem.create({
            libraryId,
            title: match?.title ?? parsed.title,
            sortTitle: parsed.sortTitle,
            year: match?.year ?? parsed.year ?? null,
            folderPath,
            mediaType: library.type,
            animeId: match?.animeId ?? null,
            tvId: match?.tvId ?? null,
            movieId: match?.movieId ?? null,
            bookId: match?.bookId ?? null,
            matchLocked: false,
          })
        } else if (!item.matchLocked && library.type !== "BOOK") {
          const match = await defaultBorealisMatcher.match({
            title: parsed.title,
            year: parsed.year,
            externalIds: parsed.externalIds,
            libraryType: library.type,
          })
          await prisma.orm.public.MediaLibraryItem.where({ id: item.id }).update({
            title: match?.title ?? parsed.title,
            sortTitle: parsed.sortTitle,
            year: match?.year ?? parsed.year ?? null,
            animeId: match?.animeId ?? null,
            tvId: match?.tvId ?? null,
            movieId: match?.movieId ?? null,
            bookId: match?.bookId ?? null,
          })
        }

        // Skip ffprobe if file size & mtime unchanged, but keep parsed episode/title metadata fresh
        if (existing && existing.fileSize === fileSize && existing.mtimeMs === mtimeMs) {
          await prisma.orm.public.MediaFile.where({ id: existing.id }).update({
            itemId: item.id,
            seasonNumber: parsed.seasonNumber ?? null,
            episodeNumber: parsed.episodeNumber ?? null,
            episodeEndNumber: parsed.episodeEndNumber ?? null,
            episodeTitle: parsed.episodeTitle ?? null,
          })
          continue
        }

        let probed
        let epubMetaPayload: Record<string, unknown> | null = null
        if (library.type === "BOOK") {
          probed = probeBookFile(objectKey)
          if (objectKey.toLowerCase().endsWith(".epub")) {
            try {
              const epubObj = await getBucketObject({ bucket: bucketName, key: objectKey })
              if (epubObj?.body) {
                const epubBuf = Buffer.from(await new Response(epubObj.body as BodyInit).arrayBuffer())
                const extracted = extractEpubMetadata(epubBuf)
                let coverKey: string | undefined
                if (extracted.coverBuffer && extracted.coverExt) {
                  coverKey = `.iris-covers/${Buffer.from(objectKey).toString("base64url")}.${extracted.coverExt}`
                  await putBucketObject({
                    bucket: bucketName,
                    key: coverKey,
                    body: extracted.coverBuffer,
                    contentType: extracted.coverMimeType || "image/jpeg",
                    contentLength: extracted.coverBuffer.byteLength,
                  })
                }
                epubMetaPayload = {
                  epubMeta: {
                    title: extracted.title,
                    author: extracted.author,
                    publisher: extracted.publisher,
                    description: extracted.description,
                    year: extracted.year,
                    totalChapters: extracted.totalChapters,
                    totalPages: extracted.totalPages,
                    coverKey,
                    coverMimeType: extracted.coverMimeType,
                  },
                }
                if (!item.matchLocked && (extracted.title || extracted.year)) {
                  await prisma.orm.public.MediaLibraryItem.where({ id: item.id }).update({
                    ...(extracted.title ? { title: extracted.title } : {}),
                    ...(extracted.year ? { year: extracted.year } : {}),
                  })
                }
              }
            } catch (epubErr) {
              console.warn(`[BorealisLibrary:Scan] EPUB metadata extraction failed for ${objectKey}:`, epubErr)
            }
          }
        } else {
          try {
            const presignedUrl = getPresignedBucketUrl({
              bucket: bucketName,
              key: objectKey,
              expiresInSec: 600,
              forBrowser: false,
            })
            probed = await probeMediaFile(presignedUrl)
          } catch (probeErr) {
            result.errors.push(
              `Probe error for ${path.posix.basename(objectKey)}: ${probeErr instanceof Error ? probeErr.message : String(probeErr)}`
            )
            probed = {
              isHdr: false,
              audioTracks: [],
              subtitleTracks: [],
              chapters: [],
            }
          }
        }

        const siblings = filesByDir.get(path.posix.dirname(objectKey)) ?? []
        const sidecars = library.type === "BOOK" ? [] : discoverSidecarSubtitles(objectKey, siblings)
        const baseSubIndex = probed.subtitleTracks.length
        const mergedSubtitles: ProbedSubtitleTrack[] = [
          ...probed.subtitleTracks,
          ...sidecars.map((sc, idx) => ({
            index: baseSubIndex + idx,
            codec: sc.format,
            language: sc.language,
            title: sc.title,
            isDefault: sc.isDefault,
            isForced: sc.isForced,
            isExternal: true,
            externalPath: sc.filePath,
          })),
        ]

        const payload = {
          itemId: item.id,
          libraryId,
          filePath: objectKey,
          fileName: path.posix.basename(objectKey),
          fileSize,
          mtimeMs,
          seasonNumber: parsed.seasonNumber ?? null,
          episodeNumber: parsed.episodeNumber ?? null,
          episodeEndNumber: parsed.episodeEndNumber ?? null,
          episodeTitle: parsed.episodeTitle ?? null,
          durationSec: probed.durationSec ?? null,
          container: probed.container ?? path.posix.extname(objectKey).slice(1).toLowerCase(),
          videoCodec: probed.videoCodec ?? null,
          videoProfile: probed.videoProfile ?? null,
          width: probed.width ?? null,
          height: probed.height ?? null,
          bitrate: probed.bitrate ?? null,
          isHdr: probed.isHdr,
          audioTracks: JSON.parse(JSON.stringify(probed.audioTracks)),
          subtitleTracks: JSON.parse(JSON.stringify(mergedSubtitles)),
          chapters: JSON.parse(JSON.stringify(epubMetaPayload ?? probed.chapters)),
        }

        if (existing) {
          await prisma.orm.public.MediaFile.where({ id: existing.id }).update(payload)
          result.updatedFiles++
        } else {
          await prisma.orm.public.MediaFile.create(payload)
          result.addedFiles++
        }
      } catch (fileErr) {
        const msg = `${objectKey}: ${fileErr instanceof Error ? fileErr.message : String(fileErr)}`
        console.warn(`[BorealisLibrary:Scan] Error processing object: ${msg}`)
        result.errors.push(msg)
      }
    }

    // Prune deleted files
    for (const existing of existingFiles) {
      if (!seenFilePaths.has(existing.filePath)) {
        await prisma.orm.public.MediaFile.where({ id: existing.id }).delete()
        result.removedFiles++
      }
    }

    // Clean up empty MediaLibraryItems (items with 0 remaining files)
    const items = await prisma.orm.public.MediaLibraryItem.where({ libraryId })
      .select("id")
      .include("files", (f) => f.select("id"))
      .all()
    for (const item of items) {
      if (!item.files || item.files.length === 0) {
        await prisma.orm.public.MediaLibraryItem.where({ id: item.id }).delete()
      }
    }

    await prisma.orm.public.MediaLibrary.where({ id: libraryId }).update({
      scanStatus: "IDLE",
      lastScannedAt: new Date(),
      lastScanError: result.errors.length > 0 ? result.errors.slice(0, 5).join("; ") : null,
    })

    const elapsedMs = Date.now() - startedAt
    console.info(
      `[BorealisLibrary:Scan] Finished "${library.name}" in ${elapsedMs}ms: scanned=${result.scannedFiles}, added=${result.addedFiles}, updated=${result.updatedFiles}, removed=${result.removedFiles}, errors=${result.errors.length}`
    )

    wsHub.broadcast("borealis:library:scan", { libraryId, status: "IDLE", result })
    return result
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error(`[BorealisLibrary:Scan] Failed scan for "${library.name}" (${libraryId}): ${msg}`)
    await prisma.orm.public.MediaLibrary.where({ id: libraryId }).update({
      scanStatus: "ERROR",
      lastScanError: msg,
    })
    wsHub.broadcast("borealis:library:scan", { libraryId, status: "ERROR", error: msg })
    throw err
  }
}
