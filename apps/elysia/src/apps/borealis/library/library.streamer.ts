import fs from "node:fs/promises"
import path from "node:path"
import crypto from "node:crypto"
import { MIME_BY_EXT } from "./library.constants"
import type { ProbedSubtitleTrack } from "./library.prober"

const SUBTITLE_CACHE_DIR = "/tmp/iris-borealis-subs"

function parseRangeHeader(rangeHeader: string | null, fileSize: number): { start: number; end: number } | null {
  if (!rangeHeader || !rangeHeader.startsWith("bytes=")) return null
  const spec = rangeHeader.slice("bytes=".length).split(",")[0]?.trim()
  if (!spec) return null

  const [rawStart, rawEnd] = spec.split("-")
  let start: number
  let end: number

  if (rawStart === "") {
    const suffix = Number(rawEnd)
    if (!Number.isFinite(suffix) || suffix <= 0) return null
    start = Math.max(0, fileSize - suffix)
    end = fileSize - 1
  } else {
    start = Number(rawStart)
    end = rawEnd ? Number(rawEnd) : fileSize - 1
  }

  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= fileSize || end < start) {
    return null
  }

  return {
    start,
    end: Math.min(end, fileSize - 1),
  }
}

/**
 * Zero-copy HTTP Range Direct Play streamer.
 */
export async function serveDirectPlay(filePath: string, request: Request): Promise<Response> {
  const file = Bun.file(filePath)
  const exists = await file.exists()
  if (!exists) {
    return new Response("Media file not found on disk", { status: 404 })
  }

  const fileSize = file.size
  const ext = path.extname(filePath).toLowerCase()
  const contentType = MIME_BY_EXT[ext] ?? "application/octet-stream"
  const range = parseRangeHeader(request.headers.get("range"), fileSize)

  if (!range) {
    return new Response(file, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(fileSize),
        "Accept-Ranges": "bytes",
        "Cache-Control": "private, max-age=3600",
      },
    })
  }

  const chunkSize = range.end - range.start + 1
  return new Response(file.slice(range.start, range.end + 1), {
    status: 206,
    headers: {
      "Content-Type": contentType,
      "Content-Range": `bytes ${range.start}-${range.end}/${fileSize}`,
      "Content-Length": String(chunkSize),
      "Accept-Ranges": "bytes",
      "Cache-Control": "private, max-age=3600",
    },
  })
}

/**
 * Lossless container remuxer (`-c:v copy` strictly, zero video transcoding).
 * Supports seeking via `-ss` and optional audio-only AAC fallback when the browser
 * cannot decode AC3/EAC3/DTS/TrueHD.
 */
export function serveLosslessRemux(
  filePath: string,
  options: {
    startSec?: number
    audioStreamIndex?: number
    audioFallback?: "copy" | "aac"
  },
  signal: AbortSignal
): Response {
  const startSec = options.startSec && options.startSec > 0 ? options.startSec : 0
  const audioMap = options.audioStreamIndex !== undefined ? `0:${options.audioStreamIndex}` : "0:a:0?"
  const audioCodecArgs = options.audioFallback === "aac" ? ["-c:a", "aac", "-b:a", "192k", "-ac", "2"] : ["-c:a", "copy"]

  const args = [
    "ffmpeg",
    "-hide_banner",
    "-loglevel",
    "error",
    ...(startSec > 0 ? ["-ss", String(startSec)] : []),
    "-i",
    filePath,
    "-map",
    "0:v:0",
    "-map",
    audioMap,
    "-c:v",
    "copy",
    ...audioCodecArgs,
    "-sn",
    "-movflags",
    "frag_keyframe+empty_moov+default_base_moof",
    "-f",
    "mp4",
    "pipe:1",
  ]

  const proc = Bun.spawn(args, {
    stdout: "pipe",
    stderr: "pipe",
  })

  const onAbort = () => {
    try {
      proc.kill()
    } catch {
      /* ignored */
    }
  }
  signal.addEventListener("abort", onAbort, { once: true })

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const reader = proc.stdout.getReader()
      try {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          if (value) controller.enqueue(value)
        }
        controller.close()
      } catch (err) {
        controller.error(err)
      } finally {
        signal.removeEventListener("abort", onAbort)
        try {
          proc.kill()
        } catch {
          /* ignored */
        }
      }
    },
    cancel() {
      signal.removeEventListener("abort", onAbort)
      try {
        proc.kill()
      } catch {
        /* ignored */
      }
    },
  })

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "video/mp4",
      "Cache-Control": "no-store",
    },
  })
}

function convertSrtToVtt(srt: string): string {
  const normalized = srt.replace(/\r\n/g, "\n").replace(/\r/g, "\n").replace(/^\uFEFF/, "")
  const converted = normalized.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, "$1.$2")
  return `WEBVTT\n\n${converted}`
}

/**
 * Serves sidecar or embedded subtitles as WebVTT (for SRT/VTT/mov_text) or raw ASS/SSA (for jassub).
 */
export async function serveSubtitleTrack(filePath: string, track: ProbedSubtitleTrack): Promise<Response> {
  const codec = track.codec.toLowerCase()
  const isAss = codec === "ass" || codec === "ssa"
  const contentType = isAss ? "text/x-ssa; charset=utf-8" : "text/vtt; charset=utf-8"

  if (track.isExternal && track.externalPath) {
    const raw = await fs.readFile(track.externalPath, "utf8")
    const body = codec === "srt" ? convertSrtToVtt(raw) : raw
    return new Response(body, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, max-age=86400",
      },
    })
  }

  if (track.streamIndex === undefined) {
    return new Response("Subtitle stream index missing", { status: 404 })
  }

  await fs.mkdir(SUBTITLE_CACHE_DIR, { recursive: true })
  const cacheKey = crypto
    .createHash("sha256")
    .update(`${filePath}:${track.streamIndex}:${isAss ? "ass" : "vtt"}`)
    .digest("hex")
  const cachePath = path.join(SUBTITLE_CACHE_DIR, `${cacheKey}.${isAss ? "ass" : "vtt"}`)

  try {
    const cached = await fs.readFile(cachePath, "utf8")
    return new Response(cached, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, max-age=86400",
      },
    })
  } catch {
    /* cache miss */
  }

  const outFormat = isAss ? "ass" : "webvtt"
  const proc = Bun.spawn(
    ["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", filePath, "-map", `0:${track.streamIndex}`, "-f", outFormat, "pipe:1"],
    {
      stdout: "pipe",
      stderr: "pipe",
    }
  )

  const [outText, errText, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ])

  if (exitCode !== 0 || !outText) {
    return new Response(`Failed to extract subtitle: ${errText.slice(0, 200)}`, { status: 500 })
  }

  await fs.writeFile(cachePath, outText, "utf8").catch(() => {})

  return new Response(outText, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "private, max-age=86400",
    },
  })
}
