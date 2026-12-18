import path from "node:path"
import { BOOK_EXTENSIONS, SUBTITLE_EXTENSIONS, VIDEO_EXTENSIONS } from "./library.constants"

export type LibraryMediaKind = "ANIME" | "TV" | "MOVIE" | "BOOK"

export interface ExternalIdHints {
  tmdbId?: number
  imdbId?: string
  tvdbId?: number
  anilistId?: number
}

export interface ParsedMediaFile {
  title: string
  sortTitle: string
  year?: number
  seasonNumber?: number
  episodeNumber?: number
  episodeEndNumber?: number
  episodeTitle?: string
  externalIds: ExternalIdHints
}

export interface DiscoveredSubtitleSidecar {
  filePath: string
  format: "srt" | "vtt" | "ass" | "ssa"
  language?: string
  title?: string
  isDefault: boolean
  isForced: boolean
}

/**
 * Clean interface for future app-wide plugins to provide custom filename/folder parsers.
 */
export interface IMediaParser {
  readonly id: string
  parseFile(filePath: string, rootPath: string, libraryType: LibraryMediaKind): ParsedMediaFile
}

const RELEASE_NOISE_RE =
  /\b(2160p|1080p|720p|480p|4k|uhd|hdr10\+?|hdr|dv|dolby\s*vision|bluray|blu-ray|bdrip|brrip|web-dl|webdl|webrip|hdtv|dvdrip|remux|x264|x265|h\.?264|h\.?265|hevc|av1|10bit|8bit|aac|ac3|eac3|dts(?:-hd)?|truehd|atmos|flac|opus|dual[\s._-]*audio|multi|repack|proper)\b.*/i

const BRACKET_TAG_RE = /\[([^\]]+)\]/g
const PAREN_YEAR_RE = /\((\d{4})\)/g
const SEASON_FOLDER_RE = /^(?:season|s|series|staffel)[\s._-]*(\d{1,3})$/i
const SPECIALS_FOLDER_RE = /^(?:specials?|season[\s._-]*0+|s0+)$/i

function normalizeTitle(raw: string, stripYear?: number): string {
  let cleaned = raw
    .replace(BRACKET_TAG_RE, " ")
    .replace(/\(\d{4}\)/g, " ")
    .replace(/[._]+/g, " ")
    .replace(RELEASE_NOISE_RE, "")
  if (stripYear) {
    cleaned = cleaned.replace(new RegExp(`(?:^|\\s)${stripYear}(?:$|\\s).*`, "g"), " ")
  }
  return cleaned
    .replace(/[-–—\s]+$/g, "")
    .replace(/\s{2,}/g, " ")
    .trim()
}

export function buildSortTitle(title: string): string {
  return title
    .replace(/^(?:the|a|an)\s+/i, "")
    .trim()
    .toLowerCase()
}

export function extractExternalIds(input: string): ExternalIdHints {
  const hints: ExternalIdHints = {}
  const tmdb = input.match(/\[tmdbid[-=](\d+)\]/i)
  if (tmdb) hints.tmdbId = Number(tmdb[1])

  const imdb = input.match(/\[imdbid[-=](tt\d+)\]/i)
  if (imdb?.[1]) hints.imdbId = imdb[1].toLowerCase()

  const tvdb = input.match(/\[tvdbid[-=](\d+)\]/i)
  if (tvdb) hints.tvdbId = Number(tvdb[1])

  const anilist = input.match(/\[anilist(?:id)?[-=](\d+)\]/i)
  if (anilist) hints.anilistId = Number(anilist[1])

  return hints
}

function extractYear(input: string): number | undefined {
  const parenMatches = [...input.matchAll(PAREN_YEAR_RE)]
  for (let i = parenMatches.length - 1; i >= 0; i--) {
    const yr = Number(parenMatches[i]?.[1])
    if (yr >= 1900 && yr <= 2100) return yr
  }
  const bare = input.match(/(?:^|[\s._-])((?:19|20)\d{2})(?:$|[\s._-])/)
  if (bare) {
    const yr = Number(bare[1])
    if (yr >= 1900 && yr <= 2100) return yr
  }
  return undefined
}

function parseEpisodeFromFilename(stem: string): {
  seasonNumber?: number
  episodeNumber?: number
  episodeEndNumber?: number
  episodeTitle?: string
  showPrefix?: string
} {
  // 1. Standard S01E02 or S01E02-E03 or S01E02E03
  const sxe = stem.match(/^(.*?)[\s._-]*[Ss](\d{1,3})[Ee](\d{1,4})(?:[-–—]?[Ee](\d{1,4}))?(?:[\s._-]+(.*))?$/)
  if (sxe) {
    const rawEpTitle = sxe[5] ? normalizeTitle(sxe[5]) : undefined
    return {
      showPrefix: sxe[1]?.trim() || undefined,
      seasonNumber: Number(sxe[2]),
      episodeNumber: Number(sxe[3]),
      episodeEndNumber: sxe[4] ? Number(sxe[4]) : undefined,
      episodeTitle: rawEpTitle || undefined,
    }
  }

  // 2. 1x02 format
  const nxn = stem.match(/^(.*?)[\s._-]+(\d{1,2})x(\d{1,4})(?:[\s._-]+(.*))?$/)
  if (nxn) {
    const rawEpTitle = nxn[4] ? normalizeTitle(nxn[4]) : undefined
    return {
      showPrefix: nxn[1]?.trim() || undefined,
      seasonNumber: Number(nxn[2]),
      episodeNumber: Number(nxn[3]),
      episodeTitle: rawEpTitle || undefined,
    }
  }

  // 3. Anime fansub: [Group] Show Title - 01 (v2) [1080p] or Show - 01
  const cleanedForAnime = stem
    .replace(BRACKET_TAG_RE, " ")
    .replace(/\(\d{3,4}p[^)]*\)/gi, " ")
    .trim()
  const animeDash = cleanedForAnime.match(/^(.*?)\s*[-–—]\s*(\d{1,4})(?:v\d+)?(?:\s*\((?:END|OVA|Special)\))?(?:\s+[-–—]?\s*(.*))?$/i)
  if (animeDash) {
    const rawEpTitle = animeDash[3] ? normalizeTitle(animeDash[3]) : undefined
    return {
      showPrefix: animeDash[1]?.trim() || undefined,
      seasonNumber: 1,
      episodeNumber: Number(animeDash[2]),
      episodeTitle: rawEpTitle || undefined,
    }
  }

  // 4. Bare Episode 01 / Ep 01 / E01
  const epOnly = cleanedForAnime.match(/^(.*?)(?:^|[\s._-])(?:Episode|Ep|E)[\s._-]*(\d{1,4})(?:[\s._-]+(.*))?$/i)
  if (epOnly) {
    const rawEpTitle = epOnly[3] ? normalizeTitle(epOnly[3]) : undefined
    return {
      showPrefix: epOnly[1]?.trim() || undefined,
      seasonNumber: 1,
      episodeNumber: Number(epOnly[2]),
      episodeTitle: rawEpTitle || undefined,
    }
  }

  return {}
}

export class DefaultJellyfinMediaParser implements IMediaParser {
  public readonly id = "default-jellyfin-anime"

  public parseFile(filePath: string, rootPath: string, libraryType: LibraryMediaKind): ParsedMediaFile {
    const rel = path.relative(path.resolve(rootPath), path.resolve(filePath))
    const segments = rel.split(path.sep).filter(Boolean)
    const fileName = segments[segments.length - 1] ?? path.basename(filePath)
    const stem = path.basename(fileName, path.extname(fileName))

    // Combine folder + filename for external ID tags
    const externalIds = extractExternalIds(rel)

    if (libraryType === "MOVIE" || libraryType === "BOOK") {
      // Movie (Year)/Movie (Year).mkv or Book Title (Year)/Book.epub or flat Title.pdf
      const parentDir = segments.length >= 2 ? segments[segments.length - 2] : ""
      const sourceText = parentDir || stem
      const year = extractYear(sourceText) ?? extractYear(stem)
      const title = normalizeTitle(sourceText, year) || normalizeTitle(stem, year) || stem
      return {
        title,
        sortTitle: buildSortTitle(title),
        year,
        externalIds,
      }
    }

    // TV or ANIME:
    // Possible layouts:
    //   Show (Year)/Season 01/Show - S01E01.mkv
    //   Show (Year)/Specials/Show - S00E01.mkv
    //   Show (Year)/Show - S01E01.mkv
    //   Show/[Group] Show - 01.mkv
    //   [Group] Show - 01.mkv (flat in root)
    let folderSeason: number | undefined
    let showDirName: string | undefined

    if (segments.length >= 3) {
      const maybeSeasonDir = segments[segments.length - 2] ?? ""
      if (SPECIALS_FOLDER_RE.test(maybeSeasonDir)) {
        folderSeason = 0
        showDirName = segments[segments.length - 3]
      } else {
        const seasonMatch = maybeSeasonDir.match(SEASON_FOLDER_RE)
        if (seasonMatch) {
          folderSeason = Number(seasonMatch[1])
          showDirName = segments[segments.length - 3]
        } else {
          showDirName = maybeSeasonDir
        }
      }
    } else if (segments.length === 2) {
      showDirName = segments[0]
    }

    const ep = parseEpisodeFromFilename(stem)
    const rawTitleSource = showDirName || ep.showPrefix || stem
    const year = extractYear(rawTitleSource) ?? extractYear(stem)
    const title = normalizeTitle(rawTitleSource, year) || stem

    const seasonNumber = ep.seasonNumber ?? folderSeason ?? 1

    return {
      title,
      sortTitle: buildSortTitle(title),
      year,
      seasonNumber,
      episodeNumber: ep.episodeNumber,
      episodeEndNumber: ep.episodeEndNumber,
      episodeTitle: ep.episodeTitle,
      externalIds,
    }
  }
}

export const defaultMediaParser = new DefaultJellyfinMediaParser()

export function isVideoFile(filePath: string): boolean {
  return VIDEO_EXTENSIONS.has(path.extname(filePath).toLowerCase())
}

export function isBookFile(filePath: string): boolean {
  return BOOK_EXTENSIONS.has(path.extname(filePath).toLowerCase())
}

/**
 * Discovers sidecar subtitle files in the same directory whose stem starts with the video's stem.
 * Example: "Show - S01E01.en.forced.srt" matches "Show - S01E01.mkv".
 */
export function discoverSidecarSubtitles(videoPath: string, siblingFiles: string[]): DiscoveredSubtitleSidecar[] {
  const videoExt = path.extname(videoPath)
  const videoStem = path.basename(videoPath, videoExt)
  const results: DiscoveredSubtitleSidecar[] = []

  for (const sibling of siblingFiles) {
    const ext = path.extname(sibling).toLowerCase()
    if (!SUBTITLE_EXTENSIONS.has(ext)) continue

    const subBase = path.basename(sibling, ext)
    if (subBase !== videoStem && !subBase.startsWith(`${videoStem}.`)) continue

    const suffix = subBase.slice(videoStem.length)
    const tokens = suffix
      .split(".")
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean)

    const isDefault = tokens.includes("default")
    const isForced = tokens.includes("forced")
    const lang = tokens.find((t) => t !== "default" && t !== "forced" && t !== "sdh" && t !== "hi" && t.length >= 2 && t.length <= 5)

    results.push({
      filePath: sibling,
      format: ext.slice(1) as DiscoveredSubtitleSidecar["format"],
      language: lang,
      title: lang ? lang.toUpperCase() : "External",
      isDefault,
      isForced,
    })
  }

  return results
}
