import crypto from "node:crypto"
import fs from "node:fs/promises"
import path from "node:path"
import { prisma } from "@NamelessLiberty/db"
import { hasPermission, IRISFlags } from "@NamelessLiberty/permissions"
import { Forbidden, NotFound, BadRequest } from "../../../core/errors/http-errors"
import {
  buildLibraryBucketName,
  deleteBucketAndContents,
  deleteBucketObject,
  ensurePrivateBucketExists,
  getPresignedBucketUrl,
  hasPublicRustFsUrl,
  moveBucketObject,
  putBucketObject,
} from "../../../core/utils/s3"
import {
  assertAllowedMediaPath,
  BOOK_EXTENSIONS,
  DIRECT_PLAY_AUDIO_CODECS,
  DIRECT_PLAY_CONTAINERS,
  getAllowedMediaRoots,
  MIME_BY_EXT,
  SUBTITLE_EXTENSIONS,
  VIDEO_EXTENSIONS,
} from "./library.constants"
import { enqueueLibraryScan } from "./library.queue"
import { LibraryWatcherManager } from "./library.watcher"
import { recordPlaybackProgress } from "./library.tracker"
import { fetchTopCharacters } from "../_shared/media-overview.helper"
import { MediaQueueManager } from "../sync/media.queue"
import type { ProbedAudioTrack, ProbedChapter, ProbedSubtitleTrack } from "./library.prober"

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "library"
}

export function canManageLibraries(permissions: readonly number[] | null | undefined): boolean {
  if (!permissions || permissions.length === 0) return false
  return (
    hasPermission(permissions, IRISFlags.ADMINISTRATOR) ||
    hasPermission(permissions, IRISFlags.MANAGE_MEDIA_LIBRARIES)
  )
}

export function buildVideoMimeCodec(codec?: string | null, profile?: string | null): string | null {
  const c = (codec ?? "").toLowerCase()
  if (c === "h264" || c === "avc" || c === "avc1") {
    return 'video/mp4; codecs="avc1.640028"'
  }
  if (c === "hevc" || c === "h265" || c === "hev1" || c === "hvc1") {
    const isMain10 = (profile ?? "").toLowerCase().includes("10")
    return isMain10 ? 'video/mp4; codecs="hev1.2.4.L120.90"' : 'video/mp4; codecs="hev1.1.6.L120.90"'
  }
  if (c === "av1" || c === "av01") {
    const is10 = (profile ?? "").toLowerCase().includes("10")
    return is10 ? 'video/mp4; codecs="av01.0.08M.10"' : 'video/mp4; codecs="av01.0.08M.08"'
  }
  if (c === "vp9") {
    return 'video/webm; codecs="vp09.00.41.08"'
  }
  return null
}

export class BorealisLibraryServ {
  private static async assertLibraryAccess(libraryId: string, userId: string, permissions?: number[] | null) {
    const library = await prisma.orm.public.MediaLibrary.where({ id: libraryId })
      .include("accessList")
      .first()
    if (!library) {
      throw new NotFound("Media library not found")
    }

    const isManager = canManageLibraries(permissions)
    const hasAccess =
      library.isPublic ||
      isManager ||
      (library.accessList ?? []).some((a) => a.userId === userId)

    if (!hasAccess) {
      throw new Forbidden("You do not have access to this media library")
    }

    return library
  }

  // =========================================================================
  // Admin Operations
  // =========================================================================

  public static async listAdminLibraries() {
    const libraries = await prisma.orm.public.MediaLibrary.orderBy((l) => l.order.asc())
      .include("accessList")
      .include("items", (i) => i.select("id"))
      .all()

    return {
      allowedRoots: getAllowedMediaRoots(),
      libraries: libraries.map((lib) => ({
        id: lib.id,
        name: lib.name,
        slug: lib.slug,
        type: lib.type,
        bucketName: lib.bucketName,
        paths: lib.paths,
        icon: lib.icon,
        order: lib.order,
        scrobbleThreshold: lib.scrobbleThreshold,
        autoWatch: lib.autoWatch,
        scanIntervalMinutes: lib.scanIntervalMinutes,
        isPublic: lib.isPublic,
        allowedUserIds: (lib.accessList ?? []).map((a) => a.userId),
        scanStatus: lib.scanStatus,
        lastScannedAt: lib.lastScannedAt,
        lastScanError: lib.lastScanError,
        itemCount: (lib.items ?? []).length,
      })),
    }
  }

  public static async createLibrary(body: {
    name: string
    type: "ANIME" | "TV" | "MOVIE" | "BOOK"
    paths?: string[]
    icon?: string | null
    scrobbleThreshold?: number
    autoWatch?: boolean
    scanIntervalMinutes?: number
    isPublic?: boolean
    allowedUserIds?: string[]
  }) {
    const validatedPaths = (body.paths ?? []).filter(Boolean)

    const baseSlug = slugify(body.name)
    let slug = baseSlug
    let counter = 1
    while (await prisma.orm.public.MediaLibrary.where({ slug }).first()) {
      slug = `${baseSlug}-${counter++}`
    }

    const bucketName = buildLibraryBucketName(slug, crypto.randomUUID())
    await ensurePrivateBucketExists(bucketName)

    const library = await prisma.orm.public.MediaLibrary.create({
      name: body.name.trim(),
      slug,
      type: body.type,
      bucketName,
      paths: validatedPaths,
      icon: body.icon ?? null,
      scrobbleThreshold: body.scrobbleThreshold ?? 90,
      autoWatch: body.autoWatch ?? true,
      scanIntervalMinutes: body.scanIntervalMinutes ?? 0,
      isPublic: body.isPublic ?? true,
    })

    if (!library.isPublic && body.allowedUserIds?.length) {
      for (const uid of body.allowedUserIds) {
        await prisma.orm.public.MediaLibraryAccess.create({
          libraryId: library.id,
          userId: uid,
        })
      }
    }

    await LibraryWatcherManager.refreshLibrary(library.id)
    void enqueueLibraryScan(library.id, "manual").catch(() => {})

    return library
  }

  public static async updateLibrary(
    libraryId: string,
    body: {
      name?: string
      type?: "ANIME" | "TV" | "MOVIE" | "BOOK"
      paths?: string[]
      icon?: string | null
      order?: number
      scrobbleThreshold?: number
      autoWatch?: boolean
      scanIntervalMinutes?: number
      isPublic?: boolean
      allowedUserIds?: string[]
    }
  ) {
    const existing = await prisma.orm.public.MediaLibrary.where({ id: libraryId }).first()
    if (!existing) throw new NotFound("Media library not found")

    const validatedPaths = body.paths ? body.paths.filter(Boolean) : undefined

    const updated = await prisma.orm.public.MediaLibrary.where({ id: libraryId }).update({
      ...(body.name !== undefined ? { name: body.name.trim() } : {}),
      ...(body.type !== undefined ? { type: body.type } : {}),
      ...(validatedPaths !== undefined ? { paths: validatedPaths } : {}),
      ...(body.icon !== undefined ? { icon: body.icon } : {}),
      ...(body.order !== undefined ? { order: body.order } : {}),
      ...(body.scrobbleThreshold !== undefined ? { scrobbleThreshold: body.scrobbleThreshold } : {}),
      ...(body.autoWatch !== undefined ? { autoWatch: body.autoWatch } : {}),
      ...(body.scanIntervalMinutes !== undefined ? { scanIntervalMinutes: body.scanIntervalMinutes } : {}),
      ...(body.isPublic !== undefined ? { isPublic: body.isPublic } : {}),
    })

    if (body.allowedUserIds !== undefined) {
      const currentAccess = await prisma.orm.public.MediaLibraryAccess.where({ libraryId }).all()
      for (const acc of currentAccess) {
        await prisma.orm.public.MediaLibraryAccess.where({ id: acc.id }).delete()
      }
      for (const uid of body.allowedUserIds) {
        await prisma.orm.public.MediaLibraryAccess.create({
          libraryId,
          userId: uid,
        })
      }
    }

    await LibraryWatcherManager.refreshLibrary(libraryId)
    return updated
  }

  public static async deleteLibrary(libraryId: string) {
    const existing = await prisma.orm.public.MediaLibrary.where({ id: libraryId }).first()
    if (!existing) throw new NotFound("Media library not found")
    LibraryWatcherManager.unwatchLibrary(libraryId)
    await prisma.orm.public.MediaLibrary.where({ id: libraryId }).delete()
    if (existing.bucketName) {
      void deleteBucketAndContents(existing.bucketName)
    }
    return { success: true }
  }

  private static resolveUploadTarget(
    library: { id: string; slug: string; type: string; bucketName: string | null },
    fileName: string,
    folder?: string,
    fallbackMime?: string
  ) {
    const ext = path.posix.extname(fileName).toLowerCase()
    if (library.type === "BOOK") {
      if (!BOOK_EXTENSIONS.has(ext)) {
        throw new BadRequest("Only .epub and .pdf files are supported in Book libraries")
      }
    } else if (!VIDEO_EXTENSIONS.has(ext) && !SUBTITLE_EXTENSIONS.has(ext)) {
      throw new BadRequest("Unsupported media or subtitle file extension")
    }

    const bucketName = library.bucketName || buildLibraryBucketName(library.slug, library.id)
    const safeName = path.posix.basename(fileName.replace(/\\/g, "/"))
    const cleanFolder = (folder ?? "")
      .replace(/\\/g, "/")
      .split("/")
      .map((s) => s.trim())
      .filter((s) => s && s !== "." && s !== "..")
      .join("/")
    const objectKey = cleanFolder ? `${cleanFolder}/${safeName}` : safeName
    const contentType = MIME_BY_EXT[ext] || fallbackMime || "application/octet-stream"
    return { bucketName, objectKey, contentType }
  }

  public static async getUploadPresign(
    libraryId: string,
    userId: string,
    permissions: number[] | null | undefined,
    fileName: string,
    folder?: string,
    fallbackMime?: string
  ) {
    const library = await this.assertLibraryAccess(libraryId, userId, permissions)
    const { bucketName, objectKey, contentType } = this.resolveUploadTarget(library, fileName, folder, fallbackMime)

    if (!library.bucketName) {
      await ensurePrivateBucketExists(bucketName)
      await prisma.orm.public.MediaLibrary.where({ id: libraryId }).update({ bucketName })
    }

    if (hasPublicRustFsUrl()) {
      const uploadUrl = getPresignedBucketUrl({
        bucket: bucketName,
        key: objectKey,
        expiresInSec: 3600,
        forBrowser: true,
        method: "PUT",
        contentType,
      })
      return { mode: "presigned" as const, uploadUrl, bucketName, objectKey, contentType }
    }

    const qs = new URLSearchParams({ fileName })
    if (folder?.trim()) qs.set("folder", folder.trim())
    return {
      mode: "direct" as const,
      uploadUrl: `/borealis/library/${libraryId}/upload-raw?${qs.toString()}`,
      bucketName,
      objectKey,
      contentType,
    }
  }

  public static async uploadRawStreamToLibrary(
    libraryId: string,
    userId: string,
    permissions: number[] | null | undefined,
    fileName: string,
    folder: string | undefined,
    contentTypeHeader: string | undefined,
    contentLength: number | undefined,
    body: ReadableStream<Uint8Array> | Uint8Array | Buffer
  ) {
    const library = await this.assertLibraryAccess(libraryId, userId, permissions)
    const { bucketName, objectKey, contentType } = this.resolveUploadTarget(library, fileName, folder, contentTypeHeader)
    if (!library.bucketName) {
      await ensurePrivateBucketExists(bucketName)
      await prisma.orm.public.MediaLibrary.where({ id: libraryId }).update({ bucketName })
    }

    await putBucketObject({
      bucket: bucketName,
      key: objectKey,
      body,
      contentType,
      contentLength,
    })

    void enqueueLibraryScan(libraryId, "manual").catch(() => {})
    return { success: true, bucketName, key: objectKey }
  }

  public static async completeUploadScan(libraryId: string, userId: string, permissions: number[] | null | undefined) {
    await this.assertLibraryAccess(libraryId, userId, permissions)
    const jobId = await enqueueLibraryScan(libraryId, "manual").catch(() => null)
    return { success: true, jobId }
  }

  public static async uploadFileToLibrary(
    libraryId: string,
    userId: string,
    permissions: number[] | null | undefined,
    file: File,
    folder?: string
  ) {
    const library = await this.assertLibraryAccess(libraryId, userId, permissions)
    const { bucketName, objectKey, contentType } = this.resolveUploadTarget(library, file.name, folder, file.type)

    if (!library.bucketName) {
      await ensurePrivateBucketExists(bucketName)
      await prisma.orm.public.MediaLibrary.where({ id: libraryId }).update({ bucketName })
    }

    await putBucketObject({
      bucket: bucketName,
      key: objectKey,
      body: file.stream() as unknown as ReadableStream,
      contentType,
      contentLength: file.size,
    })

    void enqueueLibraryScan(libraryId, "manual").catch(() => {})

    return {
      success: true,
      bucketName,
      key: objectKey,
      size: file.size,
    }
  }

  public static async triggerScan(libraryId: string) {
    const existing = await prisma.orm.public.MediaLibrary.where({ id: libraryId }).first()
    if (!existing) throw new NotFound("Media library not found")
    const jobId = await enqueueLibraryScan(libraryId, "manual")
    return { success: true, jobId }
  }

  public static async browseFilesystem(targetPath?: string) {
    const roots = getAllowedMediaRoots()
    if (!targetPath) {
      return {
        currentPath: null,
        parentPath: null,
        roots,
        directories: roots.map((r) => ({ name: r, path: r })),
      }
    }

    let resolved: string
    try {
      resolved = assertAllowedMediaPath(targetPath)
    } catch (err) {
      throw new Forbidden(err instanceof Error ? err.message : "Path not allowed")
    }

    const entries = await fs.readdir(resolved, { withFileTypes: true }).catch(() => [])
    const directories = entries
      .filter((e) => e.isDirectory() && !e.name.startsWith("."))
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((e) => ({
        name: e.name,
        path: path.join(resolved, e.name),
      }))

    const parent = path.dirname(resolved)
    let parentPath: string | null = null
    try {
      if (parent !== resolved) {
        parentPath = assertAllowedMediaPath(parent)
      }
    } catch {
      parentPath = null
    }

    return {
      currentPath: resolved,
      parentPath,
      roots,
      directories,
    }
  }

  // =========================================================================
  // User Library Browsing
  // =========================================================================

  public static async listAccessibleLibraries(userId: string, permissions?: number[] | null) {
    const all = await prisma.orm.public.MediaLibrary.orderBy((l) => l.order.asc())
      .include("accessList")
      .all()

    const isManager = canManageLibraries(permissions)
    return all
      .filter((lib) => lib.isPublic || isManager || (lib.accessList ?? []).some((a) => a.userId === userId))
      .map((lib) => ({
        id: lib.id,
        name: lib.name,
        slug: lib.slug,
        type: lib.type,
        icon: lib.icon,
        scrobbleThreshold: lib.scrobbleThreshold,
        scanStatus: lib.scanStatus,
        lastScannedAt: lib.lastScannedAt,
      }))
  }

  public static async getLibraryItems(
    libraryId: string,
    userId: string,
    permissions: number[] | null | undefined,
    query: { q?: string; page?: number; limit?: number; sort?: "title" | "recent" | "year" }
  ) {
    const library = await this.assertLibraryAccess(libraryId, userId, permissions)
    const page = query.page ?? 1
    const limit = query.limit ?? 40

    const allItems = await prisma.orm.public.MediaLibraryItem.where({ libraryId })
      .include("anime", (a) =>
        a
          .select("id", "titlePrimary", "titleSecondary", "titleNative", "coverImage", "bannerImage", "description", "status", "format", "averageScore", "seasonYear", "episodeCount")
          .include("genres", (g) => g.include("genre", (ge) => ge.select("id", "name")))
      )
      .include("tv", (t) =>
        t
          .select("id", "titlePrimary", "titleSecondary", "titleNative", "coverImage", "bannerImage", "description", "status", "averageScore", "firstAiredYear", "episodeCount")
          .include("genres", (g) => g.include("genre", (ge) => ge.select("id", "name")))
      )
      .include("movie", (m) =>
        m
          .select("id", "titlePrimary", "titleSecondary", "titleNative", "coverImage", "bannerImage", "description", "status", "averageScore", "releaseDateYear", "runtime")
          .include("genres", (g) => g.include("genre", (ge) => ge.select("id", "name")))
      )
      .include("book", (b) =>
        b
          .select("id", "titlePrimary", "titleSecondary", "coverImage", "bannerImage", "description", "status", "averageScore", "releaseDateYear", "pageCount", "chapterCount", "authors", "format")
          .include("genres", (g) => g.include("genre", (ge) => ge.select("id", "name")))
      )
      .include("files", (f) => f.select("id", "durationSec", "chapters"))
      .all()

    const q = query.q?.trim().toLowerCase()
    let filtered = q
      ? allItems.filter(
          (item) =>
            item.title.toLowerCase().includes(q) ||
            item.anime?.titlePrimary.toLowerCase().includes(q) ||
            item.tv?.titlePrimary.toLowerCase().includes(q) ||
            item.movie?.titlePrimary.toLowerCase().includes(q) ||
            item.book?.titlePrimary.toLowerCase().includes(q)
        )
      : allItems

    const sort = query.sort ?? "title"
    filtered = [...filtered].sort((a, b) => {
      if (sort === "recent") return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      if (sort === "year") return (b.year ?? 0) - (a.year ?? 0)
      return a.sortTitle.localeCompare(b.sortTitle)
    })

    const total = filtered.length
    const start = (page - 1) * limit
    const paged = filtered.slice(start, start + limit)

    const pagedFileIds = paged.flatMap((it) => (it.files ?? []).map((f) => f.id))
    const progressRows =
      pagedFileIds.length > 0 ? await prisma.orm.public.MediaPlaybackProgress.where({ userId }).all() : []
    const progressByFile = new Map(progressRows.filter((p) => pagedFileIds.includes(p.fileId)).map((p) => [p.fileId, p]))

    return {
      library: {
        id: library.id,
        name: library.name,
        slug: library.slug,
        type: library.type,
        scrobbleThreshold: library.scrobbleThreshold,
        scanStatus: library.scanStatus,
        lastScannedAt: library.lastScannedAt,
      },
      total,
      page,
      limit,
      items: paged.map((item) => {
        const meta = item.anime ?? item.tv ?? item.movie ?? item.book
        const firstFile = item.files?.[0]
        const epubMeta = (
          firstFile?.chapters as {
            epubMeta?: {
              author?: string
              publisher?: string
              description?: string
              totalChapters?: number
              totalPages?: number
              coverKey?: string
            }
          } | null
        )?.epubMeta
        const coverFallback = firstFile && epubMeta?.coverKey ? `/elysia/borealis/library/covers/${firstFile.id}` : null
        const prog = firstFile ? progressByFile.get(firstFile.id) : undefined
        const totalPages = item.book?.pageCount ?? epubMeta?.totalPages ?? null
        const totalChapters = item.book?.chapterCount ?? epubMeta?.totalChapters ?? null
        const progressPct = prog ? (prog.completed ? 100 : Math.min(100, Math.max(0, Math.round(prog.positionSec)))) : 0
        const currentPage =
          prog && totalPages
            ? prog.completed
              ? totalPages
              : Math.max(0, Math.round((prog.positionSec / 100) * totalPages))
            : 0
        const currentChapter =
          progressPct > 0 && totalChapters
            ? Math.min(totalChapters, Math.max(1, Math.round((progressPct / 100) * totalChapters)))
            : 0
        const author = item.book?.authors?.[0] ?? epubMeta?.author ?? null
        const genres = (meta?.genres ?? [])
          .map((g) => g.genre?.name)
          .filter((n): n is string => Boolean(n))
        const folder = item.folderPath.includes("/") ? item.folderPath.slice(0, item.folderPath.lastIndexOf("/")) : null
        return {
          id: item.id,
          libraryId: item.libraryId,
          folder,
          title: meta?.titlePrimary ?? item.title,
          titleSecondary: meta?.titleSecondary ?? author,
          titleNative: (item.anime ?? item.tv ?? item.movie)?.titleNative ?? null,
          year: item.year,
          mediaType: item.mediaType,
          borealisId: item.animeId ?? item.tvId ?? item.movieId ?? item.bookId ?? null,
          coverImage: meta?.coverImage ?? coverFallback,
          bannerImage: meta?.bannerImage ?? coverFallback,
          description: meta?.description ?? epubMeta?.description ?? null,
          status: meta?.status ?? null,
          format:
            item.anime?.format ??
            item.book?.format ??
            (item.mediaType === "MOVIE" ? "MOVIE" : item.mediaType === "TV" ? "TV" : item.mediaType === "BOOK" ? "BOOK" : null),
          averageScore: meta?.averageScore ?? null,
          episodeCount: item.anime?.episodeCount ?? item.tv?.episodeCount ?? null,
          runtime: item.movie?.runtime ?? null,
          genres,
          fileCount: (item.files ?? []).length,
          firstFileId: firstFile?.id ?? null,
          bookMeta:
            item.mediaType === "BOOK"
              ? {
                  author,
                  totalPages,
                  totalChapters,
                  currentPage,
                  currentChapter,
                  progressPct,
                }
              : null,
        }
      }),
    }
  }

  public static async getLibraryItemDetail(
    libraryId: string,
    itemId: string,
    userId: string,
    permissions?: number[] | null
  ) {
    const library = await this.assertLibraryAccess(libraryId, userId, permissions)
    const item = await prisma.orm.public.MediaLibraryItem.where({ id: itemId, libraryId })
      .include("anime", (a) =>
        a
          .select(
            "id",
            "titlePrimary",
            "titleSecondary",
            "coverImage",
            "bannerImage",
            "description",
            "averageScore",
            "seasonYear",
            "episodeCount",
            "status",
            "popularity",
            "favorites",
            "trailers",
            "alUpdatedAt",
            "anilistId",
            "updatedAt"
          )
          .include("genres", (g) => g.include("genre", (ge) => ge.select("id", "name")))
      )
      .include("tv", (t) =>
        t
          .select(
            "id",
            "titlePrimary",
            "titleSecondary",
            "coverImage",
            "bannerImage",
            "description",
            "averageScore",
            "firstAiredYear",
            "episodeCount",
            "status",
            "popularity",
            "favorites",
            "imdbRating",
            "trailers",
            "tvdbUpdatedAt",
            "tvDBId",
            "updatedAt"
          )
          .include("genres", (g) => g.include("genre", (ge) => ge.select("id", "name")))
      )
      .include("movie", (m) =>
        m
          .select(
            "id",
            "titlePrimary",
            "titleSecondary",
            "coverImage",
            "bannerImage",
            "description",
            "averageScore",
            "releaseDateYear",
            "runtime",
            "status",
            "popularity",
            "favorites",
            "imdbRating",
            "trailers",
            "tvdbUpdatedAt",
            "tvDBId",
            "updatedAt"
          )
          .include("genres", (g) => g.include("genre", (ge) => ge.select("id", "name")))
      )
      .include("book", (b) =>
        b
          .select(
            "id",
            "titlePrimary",
            "titleSecondary",
            "coverImage",
            "bannerImage",
            "description",
            "averageScore",
            "releaseDateYear",
            "pageCount",
            "status",
            "popularity",
            "favorites",
            "googleBooksUpdatedAt",
            "googleBookId",
            "updatedAt"
          )
          .include("genres", (g) => g.include("genre", (ge) => ge.select("id", "name")))
      )
      .include("files")
      .first()

    if (!item) throw new NotFound("Library item not found")

    const fileIds = (item.files ?? []).map((f) => f.id)
    const progressRows =
      fileIds.length > 0
        ? await prisma.orm.public.MediaPlaybackProgress.where({ userId }).all()
        : []
    const progressByFile = new Map(progressRows.filter((p) => fileIds.includes(p.fileId)).map((p) => [p.fileId, p]))

    const sortedFiles = [...(item.files ?? [])].sort((a, b) => {
      const sa = a.seasonNumber ?? 1
      const sb = b.seasonNumber ?? 1
      if (sa !== sb) return sa - sb
      const ea = a.episodeNumber ?? 0
      const eb = b.episodeNumber ?? 0
      if (ea !== eb) return ea - eb
      return a.fileName.localeCompare(b.fileName)
    })

    const meta = item.anime ?? item.tv ?? item.movie ?? item.book
    const borealisId = item.animeId ?? item.tvId ?? item.movieId ?? item.bookId ?? null
    const firstFile = sortedFiles[0]
    const epubMeta = (firstFile?.chapters as { epubMeta?: { author?: string; publisher?: string; description?: string; coverKey?: string } } | null)?.epubMeta
    const coverFallback = firstFile && epubMeta?.coverKey ? `/elysia/borealis/library/covers/${firstFile.id}` : null

    // Trigger Borealis freshness queue on load if matched entity is stale or missing sync timestamp
    if (item.anime) {
      MediaQueueManager.queueIfStale(
        "ANIME",
        item.anime.id,
        { updatedAt: item.anime.updatedAt, status: item.anime.status, alUpdatedAt: item.anime.alUpdatedAt },
        item.anime.anilistId
      )
    } else if (item.tv) {
      MediaQueueManager.queueIfStale(
        "TV",
        item.tv.id,
        { updatedAt: item.tv.updatedAt, status: item.tv.status, tvdbUpdatedAt: item.tv.tvdbUpdatedAt },
        item.tv.tvDBId
      )
    } else if (item.movie) {
      MediaQueueManager.queueIfStale(
        "MOVIE",
        item.movie.id,
        { updatedAt: item.movie.updatedAt, status: item.movie.status, tvdbUpdatedAt: item.movie.tvdbUpdatedAt },
        item.movie.tvDBId
      )
    } else if (item.book) {
      MediaQueueManager.queueIfStale(
        "BOOK",
        item.book.id,
        { updatedAt: item.book.updatedAt, status: item.book.status, googleBooksUpdatedAt: item.book.googleBooksUpdatedAt },
        item.book.googleBookId
      )
    }

    const characters = borealisId ? await fetchTopCharacters(item.mediaType, borealisId).catch(() => []) : []

    return {
      library: {
        id: library.id,
        name: library.name,
        type: library.type,
        scrobbleThreshold: library.scrobbleThreshold,
      },
      item: {
        id: item.id,
        title: meta?.titlePrimary ?? item.title,
        subtitle: meta?.titleSecondary ?? epubMeta?.author ?? null,
        year: item.year,
        folderPath: item.folderPath,
        mediaType: item.mediaType,
        animeId: item.animeId,
        tvId: item.tvId,
        movieId: item.movieId,
        bookId: item.bookId,
        matchLocked: item.matchLocked,
        coverImage: meta?.coverImage ?? coverFallback,
        bannerImage: meta?.bannerImage ?? coverFallback,
        description: meta?.description ?? epubMeta?.description ?? null,
        averageScore: meta?.averageScore ?? null,
        status: meta?.status ?? null,
        popularity: meta?.popularity ?? 0,
        favorites: meta?.favorites ?? 0,
        imdbRating: item.movie?.imdbRating ?? item.tv?.imdbRating ?? null,
        runtime: item.movie?.runtime ?? null,
        episodeCount: item.anime?.episodeCount ?? item.tv?.episodeCount ?? null,
        genres: (meta?.genres ?? []).map((g) => g.genre?.name).filter((n): n is string => Boolean(n)),
        trailers: Array.isArray((item.anime ?? item.tv ?? item.movie)?.trailers) ? (item.anime ?? item.tv ?? item.movie)!.trailers : [],
        characters,
      },
      files: sortedFiles.map((f) => {
        const prog = progressByFile.get(f.id)
        return {
          id: f.id,
          fileName: f.fileName,
          fileSize: Number(f.fileSize),
          seasonNumber: f.seasonNumber,
          episodeNumber: f.episodeNumber,
          episodeEndNumber: f.episodeEndNumber,
          episodeTitle: f.episodeTitle,
          durationSec: f.durationSec,
          container: f.container,
          videoCodec: f.videoCodec,
          videoProfile: f.videoProfile,
          width: f.width,
          height: f.height,
          bitrate: f.bitrate,
          isHdr: f.isHdr,
          audioTracks: f.audioTracks,
          subtitleTracks: f.subtitleTracks,
          progress: prog
            ? {
                positionSec: prog.positionSec,
                durationSec: prog.durationSec,
                completed: prog.completed,
                lastWatchedAt: prog.lastWatchedAt,
              }
            : null,
        }
      }),
    }
  }

  public static async fixItemMatch(
    libraryId: string,
    itemId: string,
    body: { mediaType: "ANIME" | "TV" | "MOVIE" | "BOOK"; mediaId: number; seasonNumber?: number | null; lockMatch?: boolean }
  ) {
    const item = await prisma.orm.public.MediaLibraryItem.where({ id: itemId, libraryId }).first()
    if (!item) throw new NotFound("Library item not found")

    let title = item.title
    let year = item.year

    if (body.mediaType === "ANIME") {
      const anime = await prisma.orm.public.Anime.where({ id: body.mediaId }).select("id", "titlePrimary", "seasonYear").first()
      if (!anime) throw new NotFound("Anime not found in Borealis")
      title = anime.titlePrimary
      year = anime.seasonYear ?? year
    } else if (body.mediaType === "TV") {
      const tv = await prisma.orm.public.Tv.where({ id: body.mediaId }).select("id", "titlePrimary", "firstAiredYear").first()
      if (!tv) throw new NotFound("TV show not found in Borealis")
      title = tv.titlePrimary
      year = tv.firstAiredYear ?? year
    } else if (body.mediaType === "BOOK") {
      const book = await prisma.orm.public.Book.where({ id: body.mediaId }).select("id", "titlePrimary", "releaseDateYear").first()
      if (!book) throw new NotFound("Book not found in Borealis")
      title = book.titlePrimary
      year = book.releaseDateYear ?? year
    } else {
      const movie = await prisma.orm.public.Movie.where({ id: body.mediaId }).select("id", "titlePrimary", "releaseDateYear").first()
      if (!movie) throw new NotFound("Movie not found in Borealis")
      title = movie.titlePrimary
      year = movie.releaseDateYear ?? year
    }

    return await prisma.orm.public.MediaLibraryItem.where({ id: itemId }).update({
      title,
      year,
      mediaType: body.mediaType,
      animeId: body.mediaType === "ANIME" ? body.mediaId : null,
      tvId: body.mediaType === "TV" ? body.mediaId : null,
      movieId: body.mediaType === "MOVIE" ? body.mediaId : null,
      bookId: body.mediaType === "BOOK" ? body.mediaId : null,
      seasonNumber: body.seasonNumber !== undefined ? body.seasonNumber : item.seasonNumber,
      matchLocked: body.lockMatch ?? true,
    })
  }

  public static async moveItemToFolder(
    libraryId: string,
    itemId: string,
    targetFolder: string | null,
    userId: string,
    permissions?: number[] | null
  ) {
    const library = await this.assertLibraryAccess(libraryId, userId, permissions)
    const bucketName = library.bucketName || buildLibraryBucketName(library.slug, library.id)
    const item = await prisma.orm.public.MediaLibraryItem.where({ id: itemId, libraryId })
      .include("files")
      .first()
    if (!item) throw new NotFound("Library item not found")

    const cleanFolder = (targetFolder ?? "")
      .replace(/\\/g, "/")
      .split("/")
      .map((s) => s.trim())
      .filter((s) => s && s !== "." && s !== "..")
      .join("/")

    let nextItemFolderPath = item.folderPath
    for (const file of item.files ?? []) {
      const baseName = path.posix.basename(file.filePath)
      const newKey = cleanFolder ? `${cleanFolder}/${baseName}` : baseName
      if (newKey !== file.filePath) {
        await moveBucketObject(bucketName, file.filePath, newKey)
        await prisma.orm.public.MediaFile.where({ id: file.id }).update({ filePath: newKey })
      }
      if (library.type === "BOOK") {
        nextItemFolderPath = newKey
      }
    }

    if (library.type === "BOOK") {
      await prisma.orm.public.MediaLibraryItem.where({ id: itemId }).update({ folderPath: nextItemFolderPath })
    }

    return { success: true, folder: cleanFolder || null, folderPath: nextItemFolderPath }
  }

  public static async deleteLibraryItem(
    libraryId: string,
    itemId: string,
    userId: string,
    permissions?: number[] | null
  ) {
    const library = await this.assertLibraryAccess(libraryId, userId, permissions)
    const bucketName = library.bucketName || buildLibraryBucketName(library.slug, library.id)
    const item = await prisma.orm.public.MediaLibraryItem.where({ id: itemId, libraryId })
      .include("files")
      .first()
    if (!item) throw new NotFound("Library item not found")

    for (const file of item.files ?? []) {
      await deleteBucketObject(bucketName, file.filePath).catch(() => {})
      const ch = file.chapters as { epubMeta?: { coverKey?: string } } | null
      if (ch?.epubMeta?.coverKey) {
        await deleteBucketObject(bucketName, ch.epubMeta.coverKey).catch(() => {})
      }
    }

    await prisma.orm.public.MediaLibraryItem.where({ id: itemId }).delete()
    return { success: true }
  }

  public static async getContinueWatching(userId: string, permissions?: number[] | null) {
    const accessible = await this.listAccessibleLibraries(userId, permissions)
    const accessibleIds = new Set(accessible.map((l) => l.id))
    if (accessibleIds.size === 0) return []

    const progressRows = await prisma.orm.public.MediaPlaybackProgress.where({ userId, completed: false })
      .orderBy((p) => p.lastWatchedAt.desc())
      .include("file", (f) =>
        f.include("item", (i) =>
          i
            .include("anime", (a) => a.select("id", "titlePrimary", "coverImage", "bannerImage"))
            .include("tv", (t) => t.select("id", "titlePrimary", "coverImage", "bannerImage"))
            .include("movie", (m) => m.select("id", "titlePrimary", "coverImage", "bannerImage"))
            .include("book", (b) => b.select("id", "titlePrimary", "coverImage", "bannerImage"))
        )
      )
      .all()

    return progressRows
      .filter((row) => row.positionSec > 5 && row.file?.item && accessibleIds.has(row.file.libraryId))
      .slice(0, 20)
      .map((row) => {
        const file = row.file!
        const item = file.item!
        const meta = item.anime ?? item.tv ?? item.movie ?? item.book
        return {
          fileId: file.id,
          itemId: item.id,
          libraryId: file.libraryId,
          title: meta?.titlePrimary ?? item.title,
          episodeNumber: file.episodeNumber,
          seasonNumber: file.seasonNumber,
          episodeTitle: file.episodeTitle,
          coverImage: meta?.coverImage ?? null,
          bannerImage: meta?.bannerImage ?? null,
          positionSec: row.positionSec,
          durationSec: row.durationSec,
          lastWatchedAt: row.lastWatchedAt,
        }
      })
  }

  public static async findPlayableForMedia(
    mediaType: string,
    mediaId: number,
    userId: string,
    permissions?: number[] | null
  ) {
    const accessible = await this.listAccessibleLibraries(userId, permissions)
    const accessibleIds = new Set(accessible.map((l) => l.id))
    if (accessibleIds.size === 0) return { available: false, matches: [] }

    const normalized = mediaType.toUpperCase()
    const items = await (normalized === "ANIME"
      ? prisma.orm.public.MediaLibraryItem.where({ animeId: mediaId })
      : normalized === "TV"
        ? prisma.orm.public.MediaLibraryItem.where({ tvId: mediaId })
        : normalized === "BOOK"
          ? prisma.orm.public.MediaLibraryItem.where({ bookId: mediaId })
          : prisma.orm.public.MediaLibraryItem.where({ movieId: mediaId }))
      .include("library", (l) => l.select("id", "name", "type"))
      .include("files")
      .all()

    const accessibleItems = items.filter((i) => accessibleIds.has(i.libraryId) && (i.files?.length ?? 0) > 0)
    if (accessibleItems.length === 0) return { available: false, matches: [] }

    const allFileIds = accessibleItems.flatMap((i) => (i.files ?? []).map((f) => f.id))
    const progressRows = allFileIds.length > 0 ? await prisma.orm.public.MediaPlaybackProgress.where({ userId }).all() : []
    const progressByFile = new Map(progressRows.filter((p) => allFileIds.includes(p.fileId)).map((p) => [p.fileId, p]))

    const matches = accessibleItems.map((i) => {
      const sorted = [...(i.files ?? [])].sort((a, b) => {
        const sa = a.seasonNumber ?? 1
        const sb = b.seasonNumber ?? 1
        if (sa !== sb) return sa - sb
        const ea = a.episodeNumber ?? 0
        const eb = b.episodeNumber ?? 0
        if (ea !== eb) return ea - eb
        return a.fileName.localeCompare(b.fileName)
      })
      return {
        libraryId: i.libraryId,
        libraryName: i.library?.name ?? "Library",
        itemId: i.id,
        firstFileId: sorted[0]?.id ?? null,
        fileCount: sorted.length,
        files: sorted.map((f) => {
          const prog = progressByFile.get(f.id)
          return {
            id: f.id,
            fileName: f.fileName,
            fileSize: Number(f.fileSize),
            seasonNumber: f.seasonNumber,
            episodeNumber: f.episodeNumber,
            episodeEndNumber: f.episodeEndNumber,
            episodeTitle: f.episodeTitle,
            durationSec: f.durationSec,
            container: f.container,
            videoCodec: f.videoCodec,
            videoProfile: f.videoProfile,
            width: f.width,
            height: f.height,
            bitrate: f.bitrate,
            isHdr: f.isHdr,
            audioTracks: f.audioTracks,
            subtitleTracks: f.subtitleTracks,
            progress: prog
              ? {
                  positionSec: prog.positionSec,
                  durationSec: prog.durationSec,
                  completed: prog.completed,
                  lastWatchedAt: prog.lastWatchedAt,
                }
              : null,
          }
        }),
      }
    })

    return {
      available: matches.length > 0,
      matches,
    }
  }

  // =========================================================================
  // Playback, Streaming & Progress
  // =========================================================================

  public static async getPlaybackManifest(fileId: string, userId: string, permissions?: number[] | null) {
    const file = await prisma.orm.public.MediaFile.where({ id: fileId })
      .include("item", (i) =>
        i
          .include("library")
          .include("anime", (a) => a.select("id", "titlePrimary", "coverImage", "bannerImage"))
          .include("tv", (t) => t.select("id", "titlePrimary", "coverImage", "bannerImage"))
          .include("movie", (m) => m.select("id", "titlePrimary", "coverImage", "bannerImage"))
          .include("book", (b) => b.select("id", "titlePrimary", "coverImage", "bannerImage"))
          .include("files", (f) => f.select("id", "seasonNumber", "episodeNumber", "episodeTitle", "fileName", "durationSec"))
      )
      .first()

    if (!file || !file.item) throw new NotFound("Media file not found")
    await this.assertLibraryAccess(file.libraryId, userId, permissions)

    const progress = await prisma.orm.public.MediaPlaybackProgress.where({ userId, fileId }).first()
    const prefs = await prisma.orm.public.MediaUserPreference.where({ userId }).first()

    const siblings = [...(file.item.files ?? [])].sort((a, b) => {
      const sa = a.seasonNumber ?? 1
      const sb = b.seasonNumber ?? 1
      if (sa !== sb) return sa - sb
      return (a.episodeNumber ?? 0) - (b.episodeNumber ?? 0)
    })

    const currentIdx = siblings.findIndex((s) => s.id === file.id)
    const prevFileId = currentIdx > 0 ? (siblings[currentIdx - 1]?.id ?? null) : null
    const nextFileId = currentIdx >= 0 && currentIdx < siblings.length - 1 ? (siblings[currentIdx + 1]?.id ?? null) : null

    const audioTracks = (file.audioTracks as ProbedAudioTrack[] | null) ?? []
    const subtitleTracks = (file.subtitleTracks as ProbedSubtitleTrack[] | null) ?? []
    const chapters = (file.chapters as ProbedChapter[] | null) ?? []

    const containerOk = DIRECT_PLAY_CONTAINERS.has((file.container ?? "").toLowerCase())
    const defaultAudio = audioTracks.find((a) => a.isDefault) ?? audioTracks[0]
    const audioOk = !defaultAudio || DIRECT_PLAY_AUDIO_CODECS.has(defaultAudio.codec.toLowerCase())

    const meta = file.item.anime ?? file.item.tv ?? file.item.movie ?? file.item.book

    return {
      file: {
        id: file.id,
        itemId: file.itemId,
        libraryId: file.libraryId,
        fileName: file.fileName,
        fileSize: Number(file.fileSize),
        seasonNumber: file.seasonNumber,
        episodeNumber: file.episodeNumber,
        episodeTitle: file.episodeTitle,
        durationSec: file.durationSec,
        container: file.container,
        videoCodec: file.videoCodec,
        videoProfile: file.videoProfile,
        videoMimeCodec: buildVideoMimeCodec(file.videoCodec, file.videoProfile),
        width: file.width,
        height: file.height,
        bitrate: file.bitrate,
        isHdr: file.isHdr,
        canDirectPlayContainer: containerOk,
        canDirectPlayDefaultAudio: audioOk,
        audioTracks,
        subtitleTracks,
        chapters,
      },
      item: {
        id: file.item.id,
        title: meta?.titlePrimary ?? file.item.title,
        coverImage: meta?.coverImage ?? null,
        bannerImage: meta?.bannerImage ?? null,
        mediaType: file.item.mediaType,
        borealisId: file.item.animeId ?? file.item.tvId ?? file.item.movieId ?? file.item.bookId ?? null,
        scrobbleThreshold: file.item.library?.scrobbleThreshold ?? 90,
      },
      resumePositionSec: progress && !progress.completed ? progress.positionSec : 0,
      completed: progress?.completed ?? false,
      prevFileId,
      nextFileId,
      episodes: siblings.map((s) => ({
        id: s.id,
        seasonNumber: s.seasonNumber,
        episodeNumber: s.episodeNumber,
        episodeTitle: s.episodeTitle,
        fileName: s.fileName,
        durationSec: s.durationSec,
      })),
      preferences: {
        autoTrackEnabled: prefs?.autoTrackEnabled ?? true,
        preferredAudioLang: prefs?.preferredAudioLang ?? null,
        preferredSubLang: prefs?.preferredSubLang ?? null,
        autoplayNext: prefs?.autoplayNext ?? true,
      },
    }
  }

  public static async getAuthorizedFile(fileId: string, userId: string, permissions?: number[] | null) {
    const file = await prisma.orm.public.MediaFile.where({ id: fileId }).first()
    if (!file) throw new NotFound("Media file not found")
    const library = await this.assertLibraryAccess(file.libraryId, userId, permissions)
    const bucketName = library.bucketName || buildLibraryBucketName(library.slug, library.id)
    return { file, bucketName }
  }

  public static async saveProgress(userId: string, fileId: string, body: { positionSec: number; durationSec?: number }) {
    return await recordPlaybackProgress(userId, fileId, body)
  }

  public static async getPreferences(userId: string) {
    const prefs = await prisma.orm.public.MediaUserPreference.where({ userId }).first()
    return {
      autoTrackEnabled: prefs?.autoTrackEnabled ?? true,
      preferredAudioLang: prefs?.preferredAudioLang ?? null,
      preferredSubLang: prefs?.preferredSubLang ?? null,
      autoplayNext: prefs?.autoplayNext ?? true,
    }
  }

  public static async updatePreferences(
    userId: string,
    body: { autoTrackEnabled?: boolean; preferredAudioLang?: string | null; preferredSubLang?: string | null; autoplayNext?: boolean }
  ) {
    const existing = await prisma.orm.public.MediaUserPreference.where({ userId }).first()
    if (existing) {
      return await prisma.orm.public.MediaUserPreference.where({ userId }).update(body)
    }
    return await prisma.orm.public.MediaUserPreference.create({
      userId,
      autoTrackEnabled: body.autoTrackEnabled ?? true,
      preferredAudioLang: body.preferredAudioLang ?? null,
      preferredSubLang: body.preferredSubLang ?? null,
      autoplayNext: body.autoplayNext ?? true,
    })
  }
}
