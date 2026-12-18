export interface ProbedAudioTrack {
  index: number
  streamIndex: number
  codec: string
  channels: number
  language?: string
  title?: string
  isDefault: boolean
}

export interface ProbedSubtitleTrack {
  index: number
  streamIndex?: number
  codec: string
  language?: string
  title?: string
  isDefault: boolean
  isForced: boolean
  isExternal: boolean
  externalPath?: string
}

export interface ProbedChapter {
  title: string
  startSec: number
  endSec: number
}

export interface ProbedMediaInfo {
  durationSec?: number
  container?: string
  videoCodec?: string
  videoProfile?: string
  width?: number
  height?: number
  bitrate?: number
  isHdr: boolean
  audioTracks: ProbedAudioTrack[]
  subtitleTracks: ProbedSubtitleTrack[]
  chapters: ProbedChapter[]
}

interface FfprobeStream {
  index: number
  codec_type?: string
  codec_name?: string
  profile?: string
  width?: number
  height?: number
  channels?: number
  bit_rate?: string
  color_transfer?: string
  color_primaries?: string
  pix_fmt?: string
  disposition?: {
    default?: number
    forced?: number
  }
  tags?: Record<string, string>
}

interface FfprobeChapter {
  start_time?: string
  end_time?: string
  tags?: {
    title?: string
  }
}

interface FfprobeOutput {
  format?: {
    format_name?: string
    duration?: string
    bit_rate?: string
  }
  streams?: FfprobeStream[]
  chapters?: FfprobeChapter[]
}

const TEXT_SUB_CODECS = new Set(["subrip", "srt", "ass", "ssa", "webvtt", "mov_text", "text"])

export function probeBookFile(fileName: string): ProbedMediaInfo {
  const lower = fileName.toLowerCase()
  const container = lower.endsWith(".pdf") ? "pdf" : "epub"
  return {
    container,
    isHdr: false,
    audioTracks: [],
    subtitleTracks: [],
    chapters: [],
  }
}

export async function probeMediaFile(filePath: string): Promise<ProbedMediaInfo> {
  const proc = Bun.spawn(
    ["ffprobe", "-v", "quiet", "-print_format", "json", "-show_format", "-show_streams", "-show_chapters", filePath],
    {
      stdout: "pipe",
      stderr: "pipe",
    }
  )

  const [stdoutText, stderrText, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ])

  if (exitCode !== 0) {
    throw new Error(`ffprobe failed (exit ${exitCode}) for "${filePath}": ${stderrText.slice(0, 300)}`)
  }

  const data = JSON.parse(stdoutText) as FfprobeOutput
  const streams = data.streams ?? []

  const videoStream = streams.find((s) => s.codec_type === "video")
  const audioStreams = streams.filter((s) => s.codec_type === "audio")
  const subStreams = streams.filter((s) => s.codec_type === "subtitle")

  const isHdr = Boolean(
    videoStream &&
      (videoStream.color_transfer === "smpte2084" ||
        videoStream.color_transfer === "arib-std-b67" ||
        videoStream.color_primaries === "bt2020")
  )

  const durationSec = data.format?.duration ? Number(data.format.duration) : undefined
  const bitrate = data.format?.bit_rate ? Number(data.format.bit_rate) : undefined
  const container = data.format?.format_name?.split(",")[0]?.toLowerCase()

  const audioTracks: ProbedAudioTrack[] = audioStreams.map((s, idx) => ({
    index: idx,
    streamIndex: s.index,
    codec: (s.codec_name ?? "unknown").toLowerCase(),
    channels: s.channels ?? 2,
    language: s.tags?.language ?? s.tags?.LANGUAGE,
    title: s.tags?.title ?? s.tags?.TITLE,
    isDefault: Boolean(s.disposition?.default),
  }))

  const subtitleTracks: ProbedSubtitleTrack[] = subStreams
    .filter((s) => TEXT_SUB_CODECS.has((s.codec_name ?? "").toLowerCase()))
    .map((s, idx) => ({
      index: idx,
      streamIndex: s.index,
      codec: (s.codec_name ?? "subrip").toLowerCase(),
      language: s.tags?.language ?? s.tags?.LANGUAGE,
      title: s.tags?.title ?? s.tags?.TITLE,
      isDefault: Boolean(s.disposition?.default),
      isForced: Boolean(s.disposition?.forced),
      isExternal: false,
    }))

  const chapters: ProbedChapter[] = (data.chapters ?? [])
    .map((ch, idx) => ({
      title: ch.tags?.title?.trim() || `Chapter ${idx + 1}`,
      startSec: Number(ch.start_time ?? 0),
      endSec: Number(ch.end_time ?? 0),
    }))
    .filter((ch) => Number.isFinite(ch.startSec) && Number.isFinite(ch.endSec))

  return {
    durationSec: durationSec && Number.isFinite(durationSec) ? durationSec : undefined,
    container,
    videoCodec: videoStream?.codec_name?.toLowerCase(),
    videoProfile: videoStream?.profile,
    width: videoStream?.width,
    height: videoStream?.height,
    bitrate: bitrate && Number.isFinite(bitrate) ? bitrate : undefined,
    isHdr,
    audioTracks,
    subtitleTracks,
    chapters,
  }
}
