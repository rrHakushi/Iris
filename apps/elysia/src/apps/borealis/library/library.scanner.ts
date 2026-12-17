import fs from "node:fs/promises"
import path from "node:path"
import { prisma } from "@NamelessLiberty/db"
import { assertAllowedMediaPath } from "./library.constants"
import { defaultMediaParser, discoverSidecarSubtitles, isVideoFile, type LibraryMediaKind } from "./library.parser"
import { probeMediaFile, type ProbedSubtitleTrack } from "./library.prober"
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

async function walkDirectory(dir: string, collector: { videos: string[]; filesByDir: Map<string, string[]> }): Promise<void> {
  let entries
  try {
    entries = await fs.readdir(dir, { withFileTypes: true })
  } catch {
    return
  }

  const siblingFiles: string[] = []
  const subdirs: string[] = []

  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      subdirs.push(full)
    } else if (entry.isFile()) {
      siblingFiles.push(full)
      if (isVideoFile(full)) {
        collector.videos.push(full)
      }
    }
  }

  collector.filesByDir.set(dir, siblingFiles)

  for (const sub of subdirs) {
    await walkDirectory(sub, collector)
  }
}

function resolveItemFolderPath(filePath: string, rootPath: string, libraryType: LibraryMediaKind): string {
  const rel = path.relative(path.resolve(rootPath), path.resolve(filePath))
  const segments = rel.split(path.sep).filter(Boolean)

  if (libraryType === "MOVIE") {
    return segments.length >= 2 && segments[0] ? path.join(path.resolve(rootPath), segments[0]) : path.resolve(filePath)
  }

  // For TV / ANIME: top-level show folder (or file itself if placed directly in root)
  return segments.length >= 2 && segments[0] ? path.join(path.resolve(rootPath), segments[0]) : path.resolve(filePath)
}

export async function scanMediaLibrary(libraryId: string): Promise<LibraryScanResult> {
  const startedAt = Date.now()
  const library = await prisma.orm.public.MediaLibrary.where({ id: libraryId }).first()
  if (!library) {
    throw new Error(`MediaLibrary ${libraryId} not found`)
  }

  console.info(`[BorealisLibrary:Scan] Starting scan for "${library.name}" (${library.type}, id=${libraryId}) roots=${JSON.stringify(library.paths)}`)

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

    for (const rawRoot of library.paths) {
      let rootPath: string
      try {
        rootPath = assertAllowedMediaPath(rawRoot)
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        console.warn(`[BorealisLibrary:Scan] Skipping disallowed root "${rawRoot}": ${msg}`)
        result.errors.push(msg)
        continue
      }

      const collector = { videos: [] as string[], filesByDir: new Map<string, string[]>() }
      await walkDirectory(rootPath, collector)
      console.info(`[BorealisLibrary:Scan] Root "${rootPath}": found ${collector.videos.length} video file(s)`)

      for (const videoPath of collector.videos) {
        result.scannedFiles++
        seenFilePaths.add(videoPath)

        try {
          const stat = await fs.stat(videoPath)
          const fileSize = BigInt(stat.size)
          const mtimeMs = BigInt(Math.trunc(stat.mtimeMs))
          const existing = existingByPath.get(videoPath)

          const parsed = defaultMediaParser.parseFile(videoPath, rootPath, library.type)
          const folderPath = resolveItemFolderPath(videoPath, rootPath, library.type)

          // Ensure MediaLibraryItem exists
          let item = await prisma.orm.public.MediaLibraryItem.where({
            libraryId,
            folderPath,
          }).first()

          if (!item) {
            const match = await defaultBorealisMatcher.match({
              title: parsed.title,
              year: parsed.year,
              externalIds: parsed.externalIds,
              libraryType: library.type,
            })
            console.info(
              `[BorealisLibrary:Scan] Created item "${parsed.title}" (${parsed.year ?? "?"}) -> ${
                match ? `matched ${match.mediaType}#${match.animeId ?? match.tvId ?? match.movieId} ("${match.title}", score=${match.score.toFixed(2)})` : "unmatched"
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
              matchLocked: false,
            })
          } else if (!item.matchLocked) {
            const match = await defaultBorealisMatcher.match({
              title: parsed.title,
              year: parsed.year,
              externalIds: parsed.externalIds,
              libraryType: library.type,
            })
            console.info(
              `[BorealisLibrary:Scan] Created item "${parsed.title}" (${parsed.year ?? "?"}) -> ${
                match ? `matched ${match.mediaType}#${match.animeId ?? match.tvId ?? match.movieId} ("${match.title}", score=${match.score.toFixed(2)})` : "unmatched"
              }`
            )
            await prisma.orm.public.MediaLibraryItem.where({ id: item.id }).update({
              title: match?.title ?? parsed.title,
              sortTitle: parsed.sortTitle,
              year: match?.year ?? parsed.year ?? null,
              animeId: match?.animeId ?? null,
              tvId: match?.tvId ?? null,
              movieId: match?.movieId ?? null,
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
          try {
            probed = await probeMediaFile(videoPath)
          } catch (probeErr) {
            result.errors.push(`Probe error for ${path.basename(videoPath)}: ${probeErr instanceof Error ? probeErr.message : String(probeErr)}`)
            probed = {
              isHdr: false,
              audioTracks: [],
              subtitleTracks: [],
              chapters: [],
            }
          }

          const siblings = collector.filesByDir.get(path.dirname(videoPath)) ?? []
          const sidecars = discoverSidecarSubtitles(videoPath, siblings)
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
            filePath: videoPath,
            fileName: path.basename(videoPath),
            fileSize,
            mtimeMs,
            seasonNumber: parsed.seasonNumber ?? null,
            episodeNumber: parsed.episodeNumber ?? null,
            episodeEndNumber: parsed.episodeEndNumber ?? null,
            episodeTitle: parsed.episodeTitle ?? null,
            durationSec: probed.durationSec ?? null,
            container: probed.container ?? path.extname(videoPath).slice(1).toLowerCase(),
            videoCodec: probed.videoCodec ?? null,
            videoProfile: probed.videoProfile ?? null,
            width: probed.width ?? null,
            height: probed.height ?? null,
            bitrate: probed.bitrate ?? null,
            isHdr: probed.isHdr,
            audioTracks: JSON.parse(JSON.stringify(probed.audioTracks)),
            subtitleTracks: JSON.parse(JSON.stringify(mergedSubtitles)),
            chapters: JSON.parse(JSON.stringify(probed.chapters)),
          }

          if (existing) {
            await prisma.orm.public.MediaFile.where({ id: existing.id }).update(payload)
            result.updatedFiles++
          } else {
            await prisma.orm.public.MediaFile.create(payload)
            result.addedFiles++
          }
        } catch (fileErr) {
          const msg = `${videoPath}: ${fileErr instanceof Error ? fileErr.message : String(fileErr)}`
          console.warn(`[BorealisLibrary:Scan] Error processing file: ${msg}`)
          result.errors.push(msg)
        }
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
