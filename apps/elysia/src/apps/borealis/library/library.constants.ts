import fs from "node:fs"
import os from "node:os"
import path from "node:path"

export const VIDEO_EXTENSIONS = new Set([".mkv", ".mp4", ".m4v", ".webm", ".mov", ".ts", ".m2ts", ".avi"])

export const BOOK_EXTENSIONS = new Set([".epub", ".pdf"])

export const SUBTITLE_EXTENSIONS = new Set([".srt", ".vtt", ".ass", ".ssa"])

export const DEFAULT_SCROBBLE_THRESHOLD = 90
export const SCROBBLE_DEDUPE_MS = 60 * 1000 // 1 minute dedupe window against concurrent duplicate requests
export const WATCHER_DEBOUNCE_MS = 2500

export const LIBRARY_SCAN_QUEUE_NAME = "borealis-library-scan"

export const DIRECT_PLAY_CONTAINERS = new Set(["mp4", "m4v", "mov", "webm"])
export const DIRECT_PLAY_AUDIO_CODECS = new Set(["aac", "mp3", "opus", "vorbis", "flac", "pcm_s16le", "pcm_s24le"])

export const MIME_BY_EXT: Record<string, string> = {
  ".mp4": "video/mp4",
  ".m4v": "video/mp4",
  ".mov": "video/quicktime",
  ".webm": "video/webm",
  ".mkv": "video/x-matroska",
  ".ts": "video/mp2t",
  ".m2ts": "video/mp2t",
  ".avi": "video/x-msvideo",
  ".epub": "application/epub+zip",
  ".pdf": "application/pdf",
  ".srt": "application/x-subrip",
  ".vtt": "text/vtt",
  ".ass": "text/x-ssa",
  ".ssa": "text/x-ssa",
}

/**
 * Returns the configured allowed root directories for media libraries.
 * - If MEDIA_ALLOWED_ROOTS is set, uses those exact paths.
 * - In production without MEDIA_ALLOWED_ROOTS, defaults to ["/media"].
 * - In local development without MEDIA_ALLOWED_ROOTS, exposes available drive roots (Windows) or ["/"] (POSIX) plus home dir.
 */
export function getAllowedMediaRoots(): string[] {
  const env = typeof Bun !== "undefined" ? Bun.env : process.env
  const raw = env.MEDIA_ALLOWED_ROOTS ?? ""
  const parsed = raw
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => path.resolve(p))

  if (parsed.length > 0) return parsed

  const isProd = env.NODE_ENV === "production" || env.BUN_ENV === "production"
  if (isProd) {
    return [path.resolve("/media")]
  }

  if (process.platform === "win32") {
    const drives: string[] = []
    for (let code = 67; code <= 90; code++) {
      const drive = `${String.fromCharCode(code)}:\\`
      try {
        if (fs.existsSync(drive)) drives.push(drive)
      } catch {
        /* ignored */
      }
    }
    return drives.length > 0 ? drives : [os.homedir()]
  }

  return ["/", os.homedir()]
}

/**
 * Validates that a target path is strictly contained within one of MEDIA_ALLOWED_ROOTS.
 * Throws if path traversal or unapproved root is detected.
 */
export function assertAllowedMediaPath(targetPath: string): string {
  const resolved = path.resolve(targetPath)
  const roots = getAllowedMediaRoots()

  const allowed = roots.some((root) => {
    const normalizedRoot = root.endsWith(path.sep) ? root : `${root}${path.sep}`
    return resolved === root || resolved.startsWith(normalizedRoot)
  })

  if (!allowed) {
    throw new Error(`Path "${targetPath}" is outside allowed media roots (${roots.join(", ")})`)
  }

  return resolved
}
