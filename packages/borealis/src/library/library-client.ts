export interface AccessibleLibrary {
  id: string
  name: string
  slug: string
  type: "ANIME" | "TV" | "MOVIE"
  icon?: string | null
  scrobbleThreshold: number
  scanStatus: "IDLE" | "SCANNING" | "ERROR"
  lastScannedAt?: string | null
}

export interface AdminLibraryRecord extends AccessibleLibrary {
  paths: string[]
  order: number
  autoWatch: boolean
  scanIntervalMinutes: number
  isPublic: boolean
  allowedUserIds: string[]
  lastScanError?: string | null
  itemCount: number
}

export interface LibraryGridItem {
  id: string
  libraryId: string
  title: string
  titleSecondary?: string | null
  titleNative?: string | null
  year?: number | null
  mediaType: "ANIME" | "TV" | "MOVIE"
  borealisId: number | null
  coverImage?: string | null
  bannerImage?: string | null
  description?: string | null
  status?: string | null
  format?: string | null
  averageScore?: number | null
  episodeCount?: number | null
  runtime?: number | null
  genres?: string[]
  fileCount: number
  firstFileId: string | null
}

export interface ContinueWatchingItem {
  fileId: string
  itemId: string
  libraryId: string
  title: string
  episodeNumber?: number | null
  seasonNumber?: number | null
  episodeTitle?: string | null
  coverImage?: string | null
  bannerImage?: string | null
  positionSec: number
  durationSec: number
  lastWatchedAt: string
}

export interface MediaAudioTrackInfo {
  index: number
  streamIndex: number
  codec: string
  channels: number
  language?: string
  title?: string
  isDefault: boolean
}

export interface MediaSubtitleTrackInfo {
  index: number
  streamIndex?: number
  codec: string
  language?: string
  title?: string
  isDefault: boolean
  isForced: boolean
  isExternal: boolean
}

export interface MediaChapterInfo {
  title: string
  startSec: number
  endSec: number
}

export interface LibraryFileDetail {
  id: string
  fileName: string
  fileSize: number
  seasonNumber?: number | null
  episodeNumber?: number | null
  episodeEndNumber?: number | null
  episodeTitle?: string | null
  durationSec?: number | null
  container?: string | null
  videoCodec?: string | null
  videoProfile?: string | null
  width?: number | null
  height?: number | null
  bitrate?: number | null
  isHdr: boolean
  audioTracks: MediaAudioTrackInfo[]
  subtitleTracks: MediaSubtitleTrackInfo[]
  progress: {
    positionSec: number
    durationSec: number
    completed: boolean
    lastWatchedAt: string
  } | null
}

export interface LibraryItemDetailResponse {
  library: {
    id: string
    name: string
    type: "ANIME" | "TV" | "MOVIE"
    scrobbleThreshold: number
  }
  item: {
    id: string
    title: string
    subtitle?: string | null
    year?: number | null
    folderPath: string
    mediaType: "ANIME" | "TV" | "MOVIE"
    animeId?: number | null
    tvId?: number | null
    movieId?: number | null
    matchLocked: boolean
    coverImage?: string | null
    bannerImage?: string | null
    description?: string | null
    averageScore?: number | null
    status?: string | null
    popularity?: number
    favorites?: number
    imdbRating?: number | null
    runtime?: number | null
    episodeCount?: number | null
    genres?: string[]
    trailers?: Array<{ id?: string; site?: string; key?: string; url?: string; name?: string; thumbnail?: string }>
    characters?: Array<{
      id: number
      characterId: number
      actorId?: number | null
      role?: string | null
      characterData?: {
        id: number
        namePrimary: string
        image?: string | null
      } | null
      actorData?: {
        id: number
        namePrimary: string
        image?: string | null
      } | null
    }>
  }
  files: LibraryFileDetail[]
}

export interface PlaybackManifest {
  file: {
    id: string
    itemId: string
    libraryId: string
    fileName: string
    fileSize: number
    seasonNumber?: number | null
    episodeNumber?: number | null
    episodeTitle?: string | null
    durationSec?: number | null
    container?: string | null
    videoCodec?: string | null
    videoProfile?: string | null
    videoMimeCodec?: string | null
    width?: number | null
    height?: number | null
    bitrate?: number | null
    isHdr: boolean
    canDirectPlayContainer: boolean
    canDirectPlayDefaultAudio: boolean
    audioTracks: MediaAudioTrackInfo[]
    subtitleTracks: MediaSubtitleTrackInfo[]
    chapters: MediaChapterInfo[]
  }
  item: {
    id: string
    title: string
    coverImage?: string | null
    bannerImage?: string | null
    mediaType: "ANIME" | "TV" | "MOVIE"
    borealisId: number | null
    scrobbleThreshold: number
  }
  resumePositionSec: number
  completed: boolean
  prevFileId: string | null
  nextFileId: string | null
  episodes: Array<{
    id: string
    seasonNumber?: number | null
    episodeNumber?: number | null
    episodeTitle?: string | null
    fileName: string
    durationSec?: number | null
  }>
  preferences: {
    autoTrackEnabled: boolean
    preferredAudioLang: string | null
    preferredSubLang: string | null
    autoplayNext: boolean
  }
}

export function getBorealisApiBase(): string {
  if (typeof window !== "undefined") {
    return (window as unknown as { __IRIS_API_URL__?: string }).__IRIS_API_URL__ || `${window.location.origin}/elysia`
  }
  return process.env.NEXT_PUBLIC_ELYSIA_URL || "http://localhost:4000"
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${getBorealisApiBase()}${path}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    ...init,
  })
  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText)
    throw new Error(text || `Request failed (${res.status})`)
  }
  return (await res.json()) as T
}

export const borealisLibraryClient = {
  getAccessibleLibraries: () => apiFetch<AccessibleLibrary[]>("/borealis/library"),

  getContinueWatching: () => apiFetch<ContinueWatchingItem[]>("/borealis/library/continue-watching"),

  getLibraryItems: (libraryId: string, params?: { q?: string; page?: number; limit?: number; sort?: "title" | "recent" | "year" }) => {
    const qs = new URLSearchParams()
    if (params?.q) qs.set("q", params.q)
    if (params?.page) qs.set("page", String(params.page))
    if (params?.limit) qs.set("limit", String(params.limit))
    if (params?.sort) qs.set("sort", params.sort)
    const suffix = qs.toString() ? `?${qs.toString()}` : ""
    return apiFetch<{
      library: AccessibleLibrary
      total: number
      page: number
      limit: number
      items: LibraryGridItem[]
    }>(`/borealis/library/${libraryId}/items${suffix}`)
  },

  getLibraryItemDetail: (libraryId: string, itemId: string) =>
    apiFetch<LibraryItemDetailResponse>(`/borealis/library/${libraryId}/items/${itemId}`),

  fixItemMatch: (libraryId: string, itemId: string, body: { mediaType: "ANIME" | "TV" | "MOVIE"; mediaId: number; seasonNumber?: number | null; lockMatch?: boolean }) =>
    apiFetch(`/borealis/library/${libraryId}/items/${itemId}/match`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  findPlayableForMedia: (mediaType: "anime" | "tv" | "movie", mediaId: number) =>
    apiFetch<{
      available: boolean
      matches: Array<{
        libraryId: string
        libraryName: string
        itemId: string
        firstFileId: string | null
        fileCount: number
        files: LibraryFileDetail[]
      }>
    }>(`/borealis/library/by-media/${mediaType}/${mediaId}`),

  getPlaybackManifest: (fileId: string) => apiFetch<PlaybackManifest>(`/borealis/library/files/${fileId}`),

  getStreamUrl: (
    fileId: string,
    opts?: { mode?: "direct" | "remux"; audioTrack?: number; audioFallback?: "copy" | "aac"; start?: number }
  ) => {
    const qs = new URLSearchParams()
    if (opts?.mode) qs.set("mode", opts.mode)
    if (opts?.audioTrack !== undefined) qs.set("audioTrack", String(opts.audioTrack))
    if (opts?.audioFallback) qs.set("audioFallback", opts.audioFallback)
    if (opts?.start && opts.start > 0) qs.set("start", String(Math.floor(opts.start)))
    const suffix = qs.toString() ? `?${qs.toString()}` : ""
    return `${getBorealisApiBase()}/borealis/library/stream/${fileId}${suffix}`
  },

  getSubtitleUrl: (fileId: string, trackIndex: number) =>
    `${getBorealisApiBase()}/borealis/library/subtitles/${fileId}/${trackIndex}`,

  saveProgress: (fileId: string, body: { positionSec: number; durationSec?: number }, keepalive = false) =>
    apiFetch<{
      positionSec: number
      durationSec: number
      percentWatched: number
      completed: boolean
      scrobbled: boolean
      scrobbleMessage?: string
      hasScore?: boolean
    }>(`/borealis/library/progress/${fileId}`, {
      method: "POST",
      body: JSON.stringify(body),
      keepalive,
    }),

  getPreferences: () =>
    apiFetch<{
      autoTrackEnabled: boolean
      preferredAudioLang: string | null
      preferredSubLang: string | null
      autoplayNext: boolean
    }>("/borealis/library/preferences"),

  updatePreferences: (body: {
    autoTrackEnabled?: boolean
    preferredAudioLang?: string | null
    preferredSubLang?: string | null
    autoplayNext?: boolean
  }) =>
    apiFetch("/borealis/library/preferences", {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  getCastDevices: () =>
    apiFetch<{
      wsConnected: boolean
      currentSessionId: string | null
      devices: Array<{
        id: string
        deviceName: string
        clientType: string
        lastActiveAt: string
        isCurrent: boolean
      }>
    }>("/borealis/library/cast/devices"),

  castToDevice: (body: { fileId: string; positionSec?: number; targetSessionId?: string }) =>
    apiFetch<{ success: boolean; delivered: boolean }>("/borealis/library/cast", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  broadcastPlaybackState: (body: {
    active: boolean
    fileId?: string
    title?: string
    subtitle?: string
    playing?: boolean
    positionSec?: number
    durationSec?: number
    volume?: number
    deviceName?: string
  }) =>
    apiFetch<{ success: boolean }>("/borealis/library/cast/state", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  sendCastCommand: (body: {
    command: "play" | "pause" | "seek" | "stop" | "volume"
    positionSec?: number
    volume?: number
    targetSessionId?: string
  }) =>
    apiFetch<{ success: boolean; delivered: boolean }>("/borealis/library/cast/command", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  // Admin
  listAdminLibraries: () =>
    apiFetch<{ allowedRoots: string[]; libraries: AdminLibraryRecord[] }>("/borealis/library/admin/libraries"),

  createLibrary: (body: {
    name: string
    type: "ANIME" | "TV" | "MOVIE"
    paths: string[]
    scrobbleThreshold?: number
    autoWatch?: boolean
    isPublic?: boolean
    allowedUserIds?: string[]
  }) =>
    apiFetch<AdminLibraryRecord>("/borealis/library/admin/libraries", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  updateLibrary: (
    libraryId: string,
    body: Partial<{
      name: string
      type: "ANIME" | "TV" | "MOVIE"
      paths: string[]
      scrobbleThreshold: number
      autoWatch: boolean
      isPublic: boolean
      allowedUserIds: string[]
    }>
  ) =>
    apiFetch<AdminLibraryRecord>(`/borealis/library/admin/libraries/${libraryId}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  deleteLibrary: (libraryId: string) =>
    apiFetch(`/borealis/library/admin/libraries/${libraryId}`, { method: "DELETE" }),

  triggerScan: (libraryId: string) =>
    apiFetch<{ success: boolean; jobId: string }>(`/borealis/library/admin/libraries/${libraryId}/scan`, {
      method: "POST",
    }),

  browseFs: (dirPath?: string) => {
    const qs = dirPath ? `?path=${encodeURIComponent(dirPath)}` : ""
    return apiFetch<{
      currentPath: string | null
      parentPath: string | null
      roots: string[]
      directories: Array<{ name: string; path: string }>
    }>(`/borealis/library/admin/browse-fs${qs}`)
  },
}
