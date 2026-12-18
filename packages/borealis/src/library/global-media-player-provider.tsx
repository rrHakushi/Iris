"use client"

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { usePathname, useRouter } from "next/navigation"
import { useWebSocket } from "@NamelessLiberty/iris/context/websocket-context"
import { useSession } from "@NamelessLiberty/eleuthia/context/session-context"
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  FloatingPipContainer,
  Html5VideoAdapter,
  MediaPlayerControls,
  MediaPlayerRoot,
  formatMediaTime,
  probeVideoCodecSupport,
  toast,
  type MediaCapabilityResult,
  type PlayerAdapter,
  type PlayerStateSnapshot,
} from "@NamelessLiberty/hephaestus"
import {
  IconBroadcast,
  IconChevronLeft,
  IconChevronRight,
  IconPlayerPause,
  IconPlayerPlay,
  IconX,
} from "@NamelessLiberty/hephaestus/icons"
import { borealisLibraryClient, getBorealisApiBase, type PlaybackManifest } from "./library-client"

const DIRECT_AUDIO_CODECS = new Set(["aac", "mp3", "opus", "vorbis", "flac", "pcm_s16le", "pcm_s24le"])
const PAUSE_DEBOUNCE_MS = 15_000
const PERIODIC_SAVE_MS = 60_000

export interface RemotePlaybackState {
  fileId: string
  title: string
  subtitle?: string
  playing: boolean
  positionSec: number
  durationSec: number
  volume: number
  deviceName: string
  fromSessionId: string
}

export interface GlobalMediaPlayerContextValue {
  manifest: PlaybackManifest | null
  loading: boolean
  error: string | null
  capability: MediaCapabilityResult | null
  playbackMode: "direct" | "remux"
  audioFallbackAac: boolean
  activeAudioIndex: number
  activeSubtitleIndex: number | null
  isMiniPlayer: boolean
  adapter: PlayerAdapter | null
  videoRef: React.RefObject<HTMLVideoElement | null>
  playerState: PlayerStateSnapshot | null
  remotePlayback: RemotePlaybackState | null
  dismissRemotePlayback: () => void
  sendRemoteCommand: (command: "play" | "pause" | "seek" | "volume", value?: number) => void
  playRemoteHere: () => void
  openMediaFile: (fileId: string) => Promise<void>
  closePlayer: () => void
  enterMiniPlayer: (redirectBack?: boolean) => void
  expandToTheater: () => void
  selectAudioTrack: (index: number) => void
  selectSubtitleTrack: (index: number | null) => void
  seekRemuxAware: (timeSec: number) => void
  setTheaterHost: (el: HTMLDivElement | null) => void
}

const GlobalMediaPlayerContext = createContext<GlobalMediaPlayerContextValue | null>(null)

export function useGlobalMediaPlayer(): GlobalMediaPlayerContextValue {
  const ctx = useContext(GlobalMediaPlayerContext)
  if (!ctx) {
    throw new Error("useGlobalMediaPlayer must be used within <GlobalMediaPlayerProvider>")
  }
  return ctx
}

export function GlobalMediaPlayerProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { subscribe } = useWebSocket()
  const { data: session } = useSession()

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const [videoEl, setVideoEl] = useState<HTMLVideoElement | null>(null)
  const adapterRef = useRef<Html5VideoAdapter | null>(null)
  const loadedKeyRef = useRef<string | null>(null)
  const lastAbsPositionRef = useRef<number>(0)
  const playbackModeRef = useRef<"direct" | "remux">("direct")
  const remuxOffsetRef = useRef<number>(0)
  const pendingStreamRef = useRef<{
    fileId: string
    mode: "direct" | "remux"
    audioIdx: number
    aacFallback: boolean
    startSec: number
  } | null>(null)
  const jassubRef = useRef<{ destroy?: () => void; setTrackByUrl?: (url: string) => void } | null>(null)
  const [theaterHost, setTheaterHost] = useState<HTMLDivElement | null>(null)

  const handleVideoRef = useCallback((el: HTMLVideoElement | null) => {
    videoRef.current = el
    setVideoEl(el)
  }, [])

  const [manifest, setManifest] = useState<PlaybackManifest | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [capability, setCapability] = useState<MediaCapabilityResult | null>(null)
  const [playbackMode, setPlaybackMode] = useState<"direct" | "remux">("direct")
  const [audioFallbackAac, setAudioFallbackAac] = useState(false)
  const [activeAudioIndex, setActiveAudioIndex] = useState(0)
  const [activeSubtitleIndex, setActiveSubtitleIndex] = useState<number | null>(null)
  const [remuxOffsetSec, setRemuxOffsetSec] = useState(0)
  const [playerState, setPlayerState] = useState<PlayerStateSnapshot | null>(null)
  const [isMiniPlayer, setIsMiniPlayer] = useState(false)

  const pauseDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const scrobbledToastShownRef = useRef<Set<string>>(new Set())
  const loadingFileIdRef = useRef<string | null>(null)
  const manifestRef = useRef<PlaybackManifest | null>(null)
  manifestRef.current = manifest
  const closePlayerRef = useRef<() => void>(() => {})
  const pendingScoreRef = useRef<{ mediaType: "ANIME" | "TV" | "MOVIE" | "BOOK"; borealisId: number; title: string } | null>(null)
  const [scorePrompt, setScorePrompt] = useState<{ mediaType: "ANIME" | "TV" | "MOVIE" | "BOOK"; borealisId: number; title: string } | null>(null)
  const [selectedScore, setSelectedScore] = useState<number>(8)
  const [savingScore, setSavingScore] = useState(false)
  const [remotePlayback, setRemotePlayback] = useState<RemotePlaybackState | null>(null)
  const lastBroadcastAtRef = useRef<number>(0)

  const isWatchRoute = Boolean(pathname?.startsWith("/borealis/watch/"))

  // Load stream URL into adapter
  const loadStream = useCallback(
    async (
      m: PlaybackManifest,
      opts: { mode: "direct" | "remux"; audioIdx: number; aacFallback: boolean; startSec: number }
    ) => {
      const streamSpec = {
        fileId: m.file.id,
        mode: opts.mode,
        audioIdx: opts.audioIdx,
        aacFallback: opts.aacFallback,
        startSec: opts.startSec,
      }
      pendingStreamRef.current = streamSpec

      const adapter = adapterRef.current
      if (!adapter) return

      const key = `${m.file.id}:${opts.mode}:${opts.audioIdx}:${opts.aacFallback}:${Math.floor(opts.startSec)}`
      if (loadedKeyRef.current === key) return
      loadedKeyRef.current = key

      const url = borealisLibraryClient.getStreamUrl(m.file.id, {
        mode: opts.mode,
        audioTrack: opts.audioIdx,
        audioFallback: opts.aacFallback ? "aac" : "copy",
        start: opts.mode === "remux" ? opts.startSec : undefined,
      })
      setRemuxOffsetSec(opts.mode === "remux" ? opts.startSec : 0)
      remuxOffsetRef.current = opts.mode === "remux" ? opts.startSec : 0
      playbackModeRef.current = opts.mode
      await adapter.load(url, opts.mode === "direct" ? opts.startSec : 0)
      await adapter.play().catch(() => {})
    },
    []
  )

  // Initialize Html5VideoAdapter whenever the <video> element mounts (Theater <-> Mini-Player)
  useEffect(() => {
    if (!videoEl || !manifest) return
    const adapter = new Html5VideoAdapter(videoEl)
    adapterRef.current = adapter
    const unsubState = adapter.on("statechange", setPlayerState)
    const unsubTime = adapter.on("timeupdate", (t) => {
      const abs = playbackModeRef.current === "remux" ? remuxOffsetRef.current + t : t
      if (abs > 0) {
        lastAbsPositionRef.current = abs
      }
    })

    const pending = pendingStreamRef.current
    if (pending && pending.fileId === manifest.file.id) {
      const resumeAt = lastAbsPositionRef.current > 0 ? lastAbsPositionRef.current : pending.startSec
      void loadStream(manifest, { ...pending, startSec: resumeAt })
    }

    return () => {
      unsubState()
      unsubTime()
      adapter.destroy()
      adapterRef.current = null
      // Allow the newly mounted <video> (in Mini-Player or Theater) to load the stream
      loadedKeyRef.current = null
    }
  }, [videoEl, manifest, loadStream])

  const flushProgress = useCallback(
    async (keepalive = false) => {
      if (!manifest || !adapterRef.current) return
      const snap = adapterRef.current.getState()
      const absolutePos = playbackMode === "remux" ? remuxOffsetSec + snap.currentTime : snap.currentTime
      const dur = manifest.file.durationSec ?? snap.duration
      if (!Number.isFinite(absolutePos) || absolutePos <= 0) return

      try {
        const res = await borealisLibraryClient.saveProgress(
          manifest.file.id,
          { positionSec: absolutePos, durationSec: dur > 0 ? dur : undefined },
          keepalive
        )
        if (res.scrobbled && res.scrobbleMessage && !scrobbledToastShownRef.current.has(manifest.file.id)) {
          scrobbledToastShownRef.current.add(manifest.file.id)
          toast.success(res.scrobbleMessage)
          if (manifest.item.borealisId && !res.hasScore) {
            pendingScoreRef.current = {
              mediaType: manifest.item.mediaType,
              borealisId: manifest.item.borealisId,
              title: manifest.item.title,
            }
          }
        }
      } catch {
        /* ignore background save failures */
      }
    },
    [manifest, playbackMode, remuxOffsetSec]
  )

  // 1) Save every 60s during active playback
  useEffect(() => {
    if (!manifest || !playerState?.playing) return
    const id = setInterval(() => {
      void flushProgress(false)
    }, PERIODIC_SAVE_MS)
    return () => clearInterval(id)
  }, [manifest, playerState?.playing, flushProgress])

  // 2) Save on pause with 15s debounce (prevents spam when toggling pause)
  useEffect(() => {
    if (!manifest || !playerState) return
    if (playerState.paused && playerState.currentTime > 1) {
      if (pauseDebounceRef.current) clearTimeout(pauseDebounceRef.current)
      pauseDebounceRef.current = setTimeout(() => {
        void flushProgress(false)
      }, PAUSE_DEBOUNCE_MS)
    } else if (playerState.playing && pauseDebounceRef.current) {
      clearTimeout(pauseDebounceRef.current)
      pauseDebounceRef.current = null
    }
  }, [manifest, playerState?.paused, playerState?.playing, playerState?.currentTime, flushProgress])

  // 3) Immediately flush when crossing scrobbleThreshold or when playback ends
  useEffect(() => {
    if (!manifest || !playerState) return
    const dur = manifest.file.durationSec ?? playerState.duration
    if (!dur || dur <= 0) return
    const absPos = playbackMode === "remux" ? remuxOffsetSec + playerState.currentTime : playerState.currentTime
    const pct = (absPos / dur) * 100
    if ((pct >= manifest.item.scrobbleThreshold || playerState.ended) && !scrobbledToastShownRef.current.has(`sent:${manifest.file.id}`)) {
      scrobbledToastShownRef.current.add(`sent:${manifest.file.id}`)
      void flushProgress(false)
    }
  }, [manifest, playerState?.currentTime, playerState?.ended, playerState?.duration, playbackMode, remuxOffsetSec, flushProgress])

  // 4) Flush on pagehide / tab close
  useEffect(() => {
    const onPageHide = () => {
      void flushProgress(true)
    }
    window.addEventListener("pagehide", onPageHide)
    return () => window.removeEventListener("pagehide", onPageHide)
  }, [flushProgress])

  // 5) Receive Cast-to-Device & Remote Playback Sync events across user's devices
  useEffect(() => {
    const currentSessionId = (session as { sessionId?: string } | null)?.sessionId

    const unsubCast = subscribe("borealis:cast:play", (payload) => {
      const data =
        (payload as { data?: { fileId?: string; positionSec?: number; targetSessionId?: string | null; fromSessionId?: string | null } })?.data ??
        (payload as { fileId?: string; positionSec?: number; targetSessionId?: string | null; fromSessionId?: string | null })
      if (!data?.fileId) return
      if (data.targetSessionId && currentSessionId && data.targetSessionId !== currentSessionId) return
      if (!data.targetSessionId && data.fromSessionId && currentSessionId && data.fromSessionId === currentSessionId) return
      setRemotePlayback(null)
      toast.info("Continuing playback on this device")
      if (typeof data.positionSec === "number" && data.positionSec > 0) {
        lastAbsPositionRef.current = data.positionSec
      }
      router.push(`/borealis/watch/${data.fileId}`)
    })

    const unsubState = subscribe("borealis:playback:state", (payload) => {
      const data =
        (payload as {
          data?: {
            active: boolean
            fileId?: string
            title?: string
            subtitle?: string
            playing?: boolean
            positionSec?: number
            durationSec?: number
            deviceName?: string
            fromSessionId?: string
          }
        })?.data ??
        (payload as unknown as {
          active: boolean
          fileId?: string
          title?: string
          subtitle?: string
          playing?: boolean
          positionSec?: number
          durationSec?: number
          deviceName?: string
          fromSessionId?: string
        })
      if (!data) return
      if (data.fromSessionId && currentSessionId && data.fromSessionId === currentSessionId) return
      if (!data.active || !data.fileId) {
        setRemotePlayback(null)
        return
      }
      setRemotePlayback({
        fileId: data.fileId,
        title: data.title || "Playing",
        subtitle: data.subtitle,
        playing: Boolean(data.playing),
        positionSec: data.positionSec ?? 0,
        durationSec: data.durationSec ?? 0,
        volume: typeof (data as { volume?: number }).volume === "number" ? (data as { volume?: number }).volume! : 1,
        deviceName: data.deviceName || "Another Device",
        fromSessionId: data.fromSessionId || "",
      })
    })

    const unsubCmd = subscribe("borealis:playback:command", (payload) => {
      const data =
        (payload as { data?: { command?: string; positionSec?: number; volume?: number; targetSessionId?: string; fromSessionId?: string } })?.data ??
        (payload as { command?: string; positionSec?: number; volume?: number; targetSessionId?: string; fromSessionId?: string })
      if (!data?.command || !adapterRef.current) return
      if (data.targetSessionId && currentSessionId && data.targetSessionId !== currentSessionId) return
      if (data.command === "play") void adapterRef.current.play().catch(() => {})
      else if (data.command === "pause") adapterRef.current.pause()
      else if (data.command === "seek" && typeof data.positionSec === "number") adapterRef.current.seek(data.positionSec)
      else if (data.command === "volume" && typeof data.volume === "number") adapterRef.current.setVolume(data.volume)
      else if (data.command === "stop") {
        const currentManifest = manifestRef.current
        closePlayerRef.current()
        toast.info("Playback transferred to another device")
        if (typeof window !== "undefined" && window.location.pathname.startsWith("/borealis/watch/")) {
          if (currentManifest) {
            router.push(`/borealis/library/${currentManifest.file.libraryId}/${currentManifest.item.id}`)
          } else {
            router.push("/borealis/library")
          }
        }
      }
    })

    return () => {
      unsubCast()
      unsubState()
      unsubCmd()
    }
  }, [subscribe, session, router])

  // Tick remotePlayback position smoothly while remote device is playing
  useEffect(() => {
    if (!remotePlayback?.playing) return
    const id = window.setInterval(() => {
      setRemotePlayback((prev) => {
        if (!prev || !prev.playing) return prev
        const nextPos = prev.durationSec > 0 ? Math.min(prev.durationSec, prev.positionSec + 1) : prev.positionSec + 1
        return { ...prev, positionSec: nextPos }
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [remotePlayback?.playing])

  // Broadcast active playback state to other devices (Spotify-style)
  useEffect(() => {
    if (!manifest || !playerState) return
    const now = Date.now()
    if (playerState.playing && now - lastBroadcastAtRef.current < 3000) return
    lastBroadcastAtRef.current = now

    const absPos = playbackMode === "remux" ? remuxOffsetSec + playerState.currentTime : playerState.currentTime
    const dur = manifest.file.durationSec ?? playerState.duration
    const subLabel =
      manifest.file.episodeNumber !== undefined && manifest.file.episodeNumber !== null
        ? `S${String(manifest.file.seasonNumber ?? 1).padStart(2, "0")}E${String(manifest.file.episodeNumber).padStart(2, "0")}`
        : undefined
    const deviceName =
      typeof window !== "undefined" && (window as unknown as { __TAURI__?: unknown }).__TAURI__
        ? "NamelessLiberty Desktop"
        : navigator.platform || "Web Browser"

    void borealisLibraryClient
      .broadcastPlaybackState({
        active: true,
        fileId: manifest.file.id,
        title: manifest.item.title,
        subtitle: subLabel,
        playing: playerState.playing,
        positionSec: absPos,
        durationSec: dur,
        volume: playerState.muted ? 0 : playerState.volume,
        deviceName,
      })
      .catch(() => {})
  }, [manifest, playerState?.playing, playerState?.currentTime, playerState?.duration, playerState?.volume, playerState?.muted, playbackMode, remuxOffsetSec])

  const openMediaFile = useCallback(
    async (fileId: string) => {
      if (manifest?.file.id === fileId || loadingFileIdRef.current === fileId) {
        setIsMiniPlayer(false)
        return
      }
      loadingFileIdRef.current = fileId

      if (manifest) {
        await flushProgress(false)
      }

      setLoading(true)
      setError(null)
      setIsMiniPlayer(false)

      try {
        const m = await borealisLibraryClient.getPlaybackManifest(fileId)
        setManifest(m)

        if (m.item.mediaType === "BOOK" || m.file.container === "pdf" || m.file.container === "epub") {
          setLoading(false)
          return
        }

        const cap = await probeVideoCodecSupport(m.file.videoMimeCodec, m.file.width, m.file.height)
        setCapability(cap)

        if (!cap.supported) {
          setLoading(false)
          return
        }

        // Choose preferred audio track
        const prefAudio = m.preferences.preferredAudioLang?.toLowerCase()
        const matchedAudio =
          (prefAudio ? m.file.audioTracks.find((a) => a.language?.toLowerCase() === prefAudio) : undefined) ??
          m.file.audioTracks.find((a) => a.isDefault) ??
          m.file.audioTracks[0]
        const audioIdx = matchedAudio?.index ?? 0
        setActiveAudioIndex(audioIdx)

        // Choose preferred subtitle track
        const prefSub = m.preferences.preferredSubLang?.toLowerCase()
        const matchedSub =
          (prefSub ? m.file.subtitleTracks.find((s) => s.language?.toLowerCase() === prefSub) : undefined) ??
          m.file.subtitleTracks.find((s) => s.isDefault)
        setActiveSubtitleIndex(matchedSub ? matchedSub.index : null)

        const audioCodec = matchedAudio?.codec?.toLowerCase() ?? "aac"
        const audioDirectOk = DIRECT_AUDIO_CODECS.has(audioCodec)
        const useRemux = !m.file.canDirectPlayContainer || !audioDirectOk
        const useAac = !audioDirectOk

        setPlaybackMode(useRemux ? "remux" : "direct")
        setAudioFallbackAac(useAac)
        loadedKeyRef.current = null
        lastAbsPositionRef.current = m.resumePositionSec || 0

        await loadStream(m, {
          mode: useRemux ? "remux" : "direct",
          audioIdx,
          aacFallback: useAac,
          startSec: m.resumePositionSec || 0,
        })
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load media file")
      } finally {
        loadingFileIdRef.current = null
        setLoading(false)
      }
    },
    [manifest, flushProgress, loadStream]
  )

  const closePlayer = useCallback(() => {
    void flushProgress(false)
    if (pauseDebounceRef.current) clearTimeout(pauseDebounceRef.current)
    pendingStreamRef.current = null
    loadedKeyRef.current = null
    lastAbsPositionRef.current = 0
    try {
      jassubRef.current?.destroy?.()
    } catch {
      /* ignored */
    }
    jassubRef.current = null
    adapterRef.current?.pause()
    if (videoRef.current) {
      try {
        videoRef.current.pause()
        videoRef.current.removeAttribute("src")
        videoRef.current.load()
      } catch {
        /* ignored */
      }
    }
    setManifest(null)
    setCapability(null)
    setIsMiniPlayer(false)
    setPlayerState(null)
    void borealisLibraryClient.broadcastPlaybackState({ active: false }).catch(() => {})
    if (pendingScoreRef.current) {
      setScorePrompt(pendingScoreRef.current)
      pendingScoreRef.current = null
    }
  }, [flushProgress])
  closePlayerRef.current = closePlayer

  // If the user navigates away from /borealis/watch/* without explicitly opening Mini-Player, close cleanly
  useEffect(() => {
    if (manifest && !isWatchRoute && !isMiniPlayer) {
      closePlayer()
    }
  }, [manifest, isWatchRoute, isMiniPlayer, closePlayer])

  const enterMiniPlayer = useCallback(
    (redirectBack = false) => {
      setIsMiniPlayer(true)
      if (redirectBack && manifest) {
        router.push(`/borealis/library/${manifest.file.libraryId}/${manifest.item.id}`)
      }
    },
    [manifest, router]
  )

  const expandToTheater = useCallback(() => {
    setIsMiniPlayer(false)
    if (manifest) {
      router.push(`/borealis/watch/${manifest.file.id}`)
    }
  }, [manifest, router])

  const selectAudioTrack = useCallback(
    (index: number) => {
      if (!manifest || !adapterRef.current) return
      const currentAbs =
        playbackMode === "remux" ? remuxOffsetSec + adapterRef.current.getState().currentTime : adapterRef.current.getState().currentTime
      const track = manifest.file.audioTracks.find((a) => a.index === index)
      const audioDirectOk = !track || DIRECT_AUDIO_CODECS.has(track.codec.toLowerCase())
      const useAac = !audioDirectOk
      setActiveAudioIndex(index)
      setPlaybackMode("remux")
      setAudioFallbackAac(useAac)
      void loadStream(manifest, {
        mode: "remux",
        audioIdx: index,
        aacFallback: useAac,
        startSec: currentAbs,
      })
    },
    [manifest, playbackMode, remuxOffsetSec, loadStream]
  )

  const seekRemuxAware = useCallback(
    (timeSec: number) => {
      if (!manifest || !adapterRef.current) return
      if (playbackMode === "direct") {
        adapterRef.current.seek(timeSec)
      } else {
        void loadStream(manifest, {
          mode: "remux",
          audioIdx: activeAudioIndex,
          aacFallback: audioFallbackAac,
          startSec: timeSec,
        })
      }
    },
    [manifest, playbackMode, activeAudioIndex, audioFallbackAac, loadStream]
  )

  // Manage ASS/SSA client-side rendering via jassub when an ASS track is active
  useEffect(() => {
    const video = videoRef.current
    if (!manifest || !video) return

    const sub = manifest.file.subtitleTracks.find((s) => s.index === activeSubtitleIndex)
    const isAss = sub && (sub.codec === "ass" || sub.codec === "ssa")

    if (!isAss) {
      try {
        jassubRef.current?.destroy?.()
      } catch {
        /* ignored */
      }
      jassubRef.current = null
      return
    }

    let cancelled = false
    const subUrl = borealisLibraryClient.getSubtitleUrl(manifest.file.id, sub.index)

    void import("jassub")
      .then((mod) => {
        if (cancelled || !videoRef.current) return
        const JASSUB = mod.default ?? (mod as unknown as new (opts: Record<string, unknown>) => unknown)
        if (jassubRef.current?.setTrackByUrl) {
          jassubRef.current.setTrackByUrl(subUrl)
          return
        }
        jassubRef.current = new (JASSUB as unknown as new (opts: Record<string, unknown>) => {
          destroy?: () => void
          setTrackByUrl?: (u: string) => void
        })({
          video: videoRef.current,
          subUrl,
        })
      })
      .catch(() => {
        /* fallback silently if WASM fails to load */
      })

    return () => {
      cancelled = true
    }
  }, [manifest, activeSubtitleIndex])

  const dismissRemotePlayback = useCallback(() => {
    setRemotePlayback(null)
  }, [])

  const sendRemoteCommand = useCallback(
    (command: "play" | "pause" | "seek" | "volume", value?: number) => {
      if (!remotePlayback) return
      if (command === "volume" && typeof value === "number") {
        setRemotePlayback((prev) => (prev ? { ...prev, volume: value } : prev))
      }
      void borealisLibraryClient
        .sendCastCommand({
          command,
          positionSec: command === "seek" ? value : undefined,
          volume: command === "volume" ? value : undefined,
          targetSessionId: remotePlayback.fromSessionId || undefined,
        })
        .catch(() => {})
    },
    [remotePlayback]
  )

  const playRemoteHere = useCallback(() => {
    if (!remotePlayback) return
    const targetFile = remotePlayback.fileId
    const pos = remotePlayback.positionSec
    const targetSess = remotePlayback.fromSessionId || undefined
    void borealisLibraryClient.sendCastCommand({ command: "stop", targetSessionId: targetSess }).catch(() => {})
    lastAbsPositionRef.current = pos
    setRemotePlayback(null)
    router.push(`/borealis/watch/${targetFile}`)
  }, [remotePlayback, router])

  // Explicitly sync native HTML5 TextTrack.mode so turning subtitles Off immediately hides them
  useEffect(() => {
    if (!videoEl) return
    const tracks = videoEl.textTracks
    for (let i = 0; i < tracks.length; i++) {
      const tr = tracks[i]
      if (!tr) continue
      if (activeSubtitleIndex === null) {
        tr.mode = "disabled"
      } else {
        const activeSub = manifest?.file.subtitleTracks.find((s) => s.index === activeSubtitleIndex)
        const isWebVtt = activeSub && activeSub.codec !== "ass" && activeSub.codec !== "ssa"
        tr.mode = isWebVtt ? "showing" : "disabled"
      }
    }
  }, [videoEl, activeSubtitleIndex, manifest])
  const activeWebVttSub = useMemo(() => {
    if (!manifest || activeSubtitleIndex === null) return null
    const sub = manifest.file.subtitleTracks.find((s) => s.index === activeSubtitleIndex)
    if (!sub || sub.codec === "ass" || sub.codec === "ssa") return null
    return {
      ...sub,
      url: borealisLibraryClient.getSubtitleUrl(manifest.file.id, sub.index),
    }
  }, [manifest, activeSubtitleIndex])

  const audioOptions = useMemo(
    () =>
      (manifest?.file.audioTracks ?? []).map((a) => ({
        index: a.index,
        label: `${a.title || a.language?.toUpperCase() || `Track ${a.index + 1}`} (${a.codec.toUpperCase()} ${a.channels}ch)`,
        language: a.language,
        codec: a.codec,
      })),
    [manifest?.file.audioTracks]
  )

  const subOptions = useMemo(
    () =>
      (manifest?.file.subtitleTracks ?? []).map((s) => ({
        index: s.index,
        label: `${s.title || s.language?.toUpperCase() || `Sub ${s.index + 1}`} (${s.codec.toUpperCase()})`,
        language: s.language,
        codec: s.codec,
        src: "",
      })),
    [manifest?.file.subtitleTracks]
  )

  const videoNode = manifest ? (
    <>
      {activeSubtitleIndex === null && (
        <style>{`
          video[data-subtitles-off="true"]::cue {
            opacity: 0 !important;
            color: transparent !important;
            background: transparent !important;
            text-shadow: none !important;
          }
          video[data-subtitles-off="true"]::-webkit-media-text-track-container {
            display: none !important;
          }
        `}</style>
      )}
      <video
        ref={handleVideoRef}
        crossOrigin="use-credentials"
        playsInline
        data-subtitles-off={activeSubtitleIndex === null ? "true" : "false"}
        className="size-full bg-black object-contain"
      >
        {activeWebVttSub && (
          <track
            key={activeWebVttSub.url}
            kind="subtitles"
            src={activeWebVttSub.url}
            srcLang={activeWebVttSub.language || "en"}
            label={activeWebVttSub.title || activeWebVttSub.language || "Subtitles"}
            default
          />
        )}
      </video>
    </>
  ) : null

  const epLabel =
    manifest?.file.episodeNumber !== undefined && manifest?.file.episodeNumber !== null
      ? `S${String(manifest.file.seasonNumber ?? 1).padStart(2, "0")}E${String(manifest.file.episodeNumber).padStart(2, "0")}${
          manifest.file.episodeTitle ? ` · ${manifest.file.episodeTitle}` : ""
        }`
      : undefined

  return (
    <GlobalMediaPlayerContext.Provider
      value={{
        manifest,
        loading,
        error,
        capability,
        playbackMode,
        audioFallbackAac,
        activeAudioIndex,
        activeSubtitleIndex,
        isMiniPlayer,
        adapter: adapterRef.current,
        videoRef,
        playerState,
        remotePlayback: !manifest ? remotePlayback : null,
        dismissRemotePlayback,
        sendRemoteCommand,
        playRemoteHere,
        openMediaFile,
        closePlayer,
        enterMiniPlayer,
        expandToTheater,
        selectAudioTrack,
        selectSubtitleTrack: setActiveSubtitleIndex,
        seekRemuxAware,
        setTheaterHost,
      }}
    >
      {children}

      {/* Render the single persistent <video> into either the Theater host or the Floating Mini-Player Window */}
      {manifest && !isMiniPlayer && theaterHost && createPortal(videoNode, theaterHost)}

      {manifest && isMiniPlayer && (
        <FloatingPipContainer
          title={manifest.item.title}
          subtitle={epLabel}
          onExpand={expandToTheater}
          onClose={closePlayer}
        >
          <MediaPlayerRoot
            adapter={adapterRef.current}
            videoRef={videoRef}
            durationOverride={manifest.file.durationSec ?? undefined}
            chapters={manifest.file.chapters ?? []}
            audioTracks={audioOptions}
            subtitleTracks={subOptions}
            activeAudioIndex={activeAudioIndex}
            activeSubtitleIndex={activeSubtitleIndex}
            onSelectAudioTrack={selectAudioTrack}
            onSelectSubtitleTrack={setActiveSubtitleIndex}
            onSeekOverride={playbackMode === "remux" ? seekRemuxAware : undefined}
            enableKeyboardShortcuts={false}
          >
            <div
              onClick={() => {
                if (!adapterRef.current) return
                if (adapterRef.current.getState().playing) adapterRef.current.pause()
                else void adapterRef.current.play().catch(() => {})
              }}
              className="size-full"
            >
              {videoNode}
            </div>
            <MediaPlayerControls />
          </MediaPlayerRoot>
        </FloatingPipContainer>
      )}

      {/* Post-Scrobble Score Prompt */}
      <Dialog open={Boolean(scorePrompt)} onOpenChange={(open) => !open && setScorePrompt(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Rate {scorePrompt?.title}</DialogTitle>
            <DialogDescription>You finished watching! Would you like to save a score to your Borealis list?</DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-5 gap-2 py-2">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
              <Button
                key={n}
                variant={selectedScore === n ? "primary" : "outline"}
                onClick={() => setSelectedScore(n)}
                className="font-mono"
              >
                {n}
              </Button>
            ))}
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setScorePrompt(null)}>
              Skip
            </Button>
            <Button
              disabled={savingScore}
              onClick={async () => {
                if (!scorePrompt) return
                setSavingScore(true)
                try {
                  const cat =
                    scorePrompt.mediaType === "ANIME"
                      ? "anime"
                      : scorePrompt.mediaType === "TV"
                        ? "tv"
                        : scorePrompt.mediaType === "BOOK"
                          ? "books"
                          : "movies"
                  const res = await fetch(`${getBorealisApiBase()}/borealis/lists/${cat}/${scorePrompt.borealisId}`, {
                    method: "POST",
                    credentials: "include",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ score: selectedScore }),
                  })
                  if (!res.ok) throw new Error("Failed to save score")
                  toast.success(`Saved ${selectedScore}/10 for ${scorePrompt.title}`)
                  setScorePrompt(null)
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Failed to save score")
                } finally {
                  setSavingScore(false)
                }
              }}
            >
              {savingScore ? "Saving..." : `Save ${selectedScore}/10`}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </GlobalMediaPlayerContext.Provider>
  )
}
