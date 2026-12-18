"use client"

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  MediaPlayerControls,
  MediaPlayerRoot,
  Spinner,
  cn,
  toast,
  useDevice,
} from "@NamelessLiberty/hephaestus"
import {
  IconAlertTriangle,
  IconBroadcast,
  IconChevronLeft,
  IconDeviceDesktop,
  IconDeviceMobile,
  IconListDetails,
  IconPlayerPlay,
  IconX,
} from "@NamelessLiberty/hephaestus/icons"
import { borealisLibraryClient } from "./library-client"
import { useGlobalMediaPlayer } from "./global-media-player-provider"
import { BookReader } from "./book-reader"

export interface BorealisPlayerProps {
  fileId: string
}

export function BorealisPlayer({ fileId }: BorealisPlayerProps) {
  const router = useRouter()
  const { isMobile } = useDevice()
  const hostRef = useRef<HTMLDivElement | null>(null)
  const [showInfoHud, setShowInfoHud] = useState(false)
  const [showEpisodes, setShowEpisodes] = useState(false)
  const [countdown, setCountdown] = useState<number | null>(null)
  const [isPortrait, setIsPortrait] = useState(false)
  const [castOpen, setCastOpen] = useState(false)
  const [castDevices, setCastDevices] = useState<
    Array<{ id: string; deviceName: string; clientType: string; lastActiveAt: string; isCurrent: boolean }>
  >([])
  const [loadingDevices, setLoadingDevices] = useState(false)

  const refreshDevices = useCallback(async () => {
    setLoadingDevices(true)
    try {
      const res = await borealisLibraryClient.getCastDevices()
      setCastDevices(res.devices.filter((d) => !d.isCurrent))
    } catch {
      setCastDevices([])
    } finally {
      setLoadingDevices(false)
    }
  }, [])

  const openCastModal = async () => {
    setCastOpen(true)
    await refreshDevices()
  }

  useEffect(() => {
    const updateOrientation = () => {
      setIsPortrait(window.innerHeight > window.innerWidth)
    }
    updateOrientation()
    window.addEventListener("resize", updateOrientation)
    window.addEventListener("orientationchange", updateOrientation)

    if (isMobile && typeof screen !== "undefined") {
      const orientation = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }
      void orientation?.lock?.("landscape").catch(() => {})
    }

    return () => {
      window.removeEventListener("resize", updateOrientation)
      window.removeEventListener("orientationchange", updateOrientation)
      if (isMobile && typeof screen !== "undefined") {
        try {
          screen.orientation?.unlock?.()
        } catch {
          /* ignored */
        }
      }
    }
  }, [isMobile])

  const {
    manifest,
    loading,
    error,
    capability,
    playbackMode,
    audioFallbackAac,
    activeAudioIndex,
    activeSubtitleIndex,
    adapter,
    videoRef,
    playerState,
    openMediaFile,
    closePlayer,
    enterMiniPlayer,
    selectAudioTrack,
    selectSubtitleTrack,
    seekRemuxAware,
    setTheaterHost,
  } = useGlobalMediaPlayer()

  const handleContinueOnDevice = useCallback(
    async (deviceId: string, deviceName?: string) => {
      if (!manifest) return
      const res = await borealisLibraryClient.castToDevice({
        fileId: manifest.file.id,
        positionSec: playerState?.currentTime ?? 0,
        targetSessionId: deviceId,
      })
      if (res.delivered) {
        toast.success(`Continuing playback on ${deviceName ?? "device"}`)
        closePlayer()
        setCastOpen(false)
        router.push(`/borealis/library/${manifest.file.libraryId}/${manifest.item.id}`)
      } else {
        toast.error("Device is not currently connected via WebSocket")
      }
    },
    [closePlayer, manifest, playerState?.currentTime, router],
  )

  useEffect(() => {
    void openMediaFile(fileId)
  }, [fileId, openMediaFile])

  useEffect(() => {
    setTheaterHost(hostRef.current)
    return () => setTheaterHost(null)
  }, [setTheaterHost, manifest?.file.id])

  // Auto-play next episode countdown when playback ends
  useEffect(() => {
    if (!playerState?.ended || !manifest?.nextFileId || !manifest.preferences.autoplayNext) {
      setCountdown(null)
      return
    }
    setCountdown(5)
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev === null) return null
        if (prev <= 1) {
          clearInterval(interval)
          router.push(`/borealis/watch/${manifest.nextFileId}`)
          return null
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [playerState?.ended, manifest?.nextFileId, manifest?.preferences.autoplayNext, router])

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

  const episodeLabel =
    manifest?.file.episodeNumber !== undefined && manifest?.file.episodeNumber !== null
      ? `S${String(manifest.file.seasonNumber ?? 1).padStart(2, "0")}E${String(manifest.file.episodeNumber).padStart(2, "0")}${
          manifest.file.episodeTitle ? ` — ${manifest.file.episodeTitle}` : ""
        }`
      : undefined

  if (loading && !manifest) {
    return (
      <div className="flex h-[calc(100vh-4rem)] w-full items-center justify-center bg-black text-white">
        <Spinner className="size-8" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex h-[calc(100vh-4rem)] w-full flex-col items-center justify-center gap-4 bg-black p-6 text-center text-white">
        <IconAlertTriangle className="size-10 text-destructive" />
        <p className="text-sm text-white/80">{error}</p>
        <Button variant="secondary" onClick={() => router.back()}>
          Go Back
        </Button>
      </div>
    )
  }

  if (manifest && (manifest.item.mediaType === "BOOK" || manifest.file.container === "pdf" || manifest.file.container === "epub")) {
    return <BookReader manifest={manifest} />
  }

  return (
    <div
      className={cn(
        "overflow-hidden bg-black text-white",
        isMobile && isPortrait
          ? "fixed left-0 top-0 z-50 h-[100dvw] w-[100dvh] origin-top-left translate-x-[100dvw] rotate-90"
          : "relative h-full w-full"
      )}
    >
      <MediaPlayerRoot
        adapter={adapter}
        videoRef={videoRef}
        durationOverride={manifest?.file.durationSec ?? undefined}
        chapters={manifest?.file.chapters ?? []}
        audioTracks={audioOptions}
        subtitleTracks={subOptions}
        activeAudioIndex={activeAudioIndex}
        activeSubtitleIndex={activeSubtitleIndex}
        onSelectAudioTrack={selectAudioTrack}
        onSelectSubtitleTrack={selectSubtitleTrack}
        onSeekOverride={playbackMode === "remux" ? seekRemuxAware : undefined}
        onTogglePlaybackInfo={() => setShowInfoHud((v) => !v)}
        contextDevices={castDevices}
        onOpenContextMenu={() => void refreshDevices()}
        onContinueOnDevice={(devId) => {
          const dev = castDevices.find((d) => d.id === devId)
          void handleContinueOnDevice(devId, dev?.deviceName)
        }}
      >
        {/* Top Bar */}
        <div data-player-ui className="pointer-events-auto absolute inset-x-0 top-0 z-20 flex items-center justify-between bg-gradient-to-b from-black/85 to-transparent p-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => router.back()}
              title="Back"
              className="inline-flex size-9 items-center justify-center rounded-lg bg-black/40 text-white hover:bg-white/15"
            >
              <IconChevronLeft className="size-5" />
            </button>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold">{manifest?.item.title}</div>
              {episodeLabel && <div className="truncate text-xs text-white/70">{episodeLabel}</div>}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {manifest && manifest.episodes.length > 1 && (
              <button
                type="button"
                onClick={() => setShowEpisodes((v) => !v)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-black/50 px-2.5 text-xs font-medium text-white hover:bg-white/15"
              >
                <IconListDetails className="size-4" />
                <span>Episodes</span>
              </button>
            )}
          </div>
        </div>

        {/* Persistent Video Portal Host */}
        <div ref={hostRef} className="size-full" />

        {/* Unsupported Codec Notice (Zero Video Transcoding) */}
        {manifest &&
          ((capability && !capability.supported) ||
            (playerState?.hasLoadedMetadata &&
              Boolean(manifest.file.videoCodec) &&
              playerState.videoWidth === 0 &&
              playerState.videoHeight === 0)) && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-black/90 p-6 text-center">
            <IconAlertTriangle className="size-10 text-amber-400" />
            <h2 className="text-lg font-semibold">Unsupported Video Codec on This Device</h2>
            <p className="max-w-md text-sm text-white/75">
              This server uses Direct Play only (no video transcoding). Your current browser or WebView could not decode the{" "}
              <span className="font-mono text-white">{manifest.file.videoCodec?.toUpperCase() || "video"}</span>
              {manifest.file.videoProfile ? ` (${manifest.file.videoProfile})` : ""} video track (audio-only playback detected).
              {manifest.file.videoCodec?.toLowerCase() === "av1"
                ? " On Windows / Tauri WebView2, make sure the AV1 Video Extension from Microsoft Store is installed or use a browser with AV1 support."
                : ""}
            </p>
            <Button variant="secondary" onClick={() => router.back()}>
              Back to Item
            </Button>
          </div>
        )}

        {/* Playback Info HUD (Live Stats for Nerds) */}
        {showInfoHud && manifest && (
          <div data-player-ui className="pointer-events-auto absolute left-4 top-16 z-30 w-80 rounded-xl border border-white/15 bg-zinc-950/90 p-3 text-xs shadow-2xl backdrop-blur">
            <div className="mb-2 flex items-center justify-between font-semibold">
              <span>Playback Info</span>
              <button type="button" onClick={() => setShowInfoHud(false)} className="text-white/60 hover:text-white">
                <IconX className="size-3.5" />
              </button>
            </div>
            <div className="space-y-1.5 text-white/80">
              <div className="flex justify-between">
                <span className="text-white/50">Mode</span>
                <Badge variant="secondary" className="h-5 text-[10px]">
                  {playbackMode === "direct" ? "Direct Play" : audioFallbackAac ? "Lossless Video Remux + AAC" : "Lossless Remux"}
                </Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-white/50">Video</span>
                <span className="font-mono">
                  {manifest.file.videoCodec?.toUpperCase() ?? "?"} · {playerState?.videoWidth || manifest.file.width}×{playerState?.videoHeight || manifest.file.height}
                  {manifest.file.isHdr ? " HDR" : ""}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/50">Container</span>
                <span className="font-mono">{manifest.file.container?.toUpperCase() ?? "?"}</span>
              </div>
              {manifest.file.bitrate && (
                <div className="flex justify-between">
                  <span className="text-white/50">Bitrate</span>
                  <span className="font-mono">{(manifest.file.bitrate / 1_000_000).toFixed(1)} Mbps</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-white/50">Buffer Health</span>
                <span className="font-mono">
                  {Math.max(0, (playerState?.bufferedEnd ?? 0) - (playerState?.currentTime ?? 0)).toFixed(1)}s
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/50">Dropped Frames</span>
                <span className="font-mono">
                  {(() => {
                    const q = videoRef.current?.getVideoPlaybackQuality?.()
                    return q ? `${q.droppedVideoFrames} / ${q.totalVideoFrames}` : "0 / 0"
                  })()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/50">Audio</span>
                <span className="font-mono">
                  {Math.round((playerState?.volume ?? 1) * 100)}%{playerState?.audioNormalization ? " · Normalized" : ""}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/50">Speed</span>
                <span className="font-mono">{playerState?.playbackRate ?? 1}x</span>
              </div>
            </div>
          </div>
        )}

        {/* Episode Selector Drawer */}
        {showEpisodes && manifest && (
          <div data-player-ui className="pointer-events-auto absolute inset-y-0 right-0 z-30 flex w-80 flex-col border-l border-white/15 bg-zinc-950/95 p-4 shadow-2xl backdrop-blur">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Episodes</h3>
              <button type="button" onClick={() => setShowEpisodes(false)} className="text-white/60 hover:text-white">
                <IconX className="size-4" />
              </button>
            </div>
            <div className="flex-1 space-y-1.5 overflow-y-auto pr-1">
              {manifest.episodes.map((ep) => {
                const active = ep.id === manifest.file.id
                return (
                  <button
                    key={ep.id}
                    type="button"
                    onClick={() => {
                      setShowEpisodes(false)
                      router.push(`/borealis/watch/${ep.id}`)
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-lg p-2 text-left text-xs transition ${
                      active ? "bg-primary/20 text-white ring-1 ring-primary/50" : "text-white/80 hover:bg-white/10"
                    }`}
                  >
                    <IconPlayerPlay className="size-3.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">
                        {ep.episodeNumber !== null && ep.episodeNumber !== undefined
                          ? `E${String(ep.episodeNumber).padStart(2, "0")}`
                          : ep.fileName}
                        {ep.episodeTitle ? ` · ${ep.episodeTitle}` : ""}
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Next Episode Countdown Overlay */}
        {countdown !== null && manifest?.nextFileId && (
          <div className="pointer-events-auto absolute bottom-24 right-6 z-30 flex items-center gap-3 rounded-xl border border-white/15 bg-zinc-950/95 p-3 shadow-2xl backdrop-blur">
            <div className="text-xs">
              <div className="text-white/60">Up Next in {countdown}s</div>
              <div className="font-semibold">Next Episode</div>
            </div>
            <Button onClick={() => router.push(`/borealis/watch/${manifest.nextFileId}`)}>
              Play Now
            </Button>
            <Button variant="ghost" onClick={() => setCountdown(null)}>
              Cancel
            </Button>
          </div>
        )}

        <MediaPlayerControls
          onEnterMiniPlayer={() => enterMiniPlayer(true)}
          onCastClick={() => void openCastModal()}
        />
      </MediaPlayerRoot>

      {/* Cast to Device Dialog */}
      <Dialog open={castOpen} onOpenChange={setCastOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Cast to Device</DialogTitle>
            <DialogDescription>Stop playback here and continue on another device or display.</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <Button
              variant="outline"
              className="w-full justify-start overflow-hidden"
              onClick={() => {
                if (adapter?.promptRemotePlayback) {
                  void adapter
                    .promptRemotePlayback()
                    .then(() => setCastOpen(false))
                    .catch((err) => toast.error(err instanceof Error ? err.message : "Browser casting unavailable"))
                } else {
                  toast.error("Browser Remote Playback is not supported here")
                }
              }}
            >
              <IconBroadcast className="mr-2 size-4 shrink-0" />
              <span className="truncate">Browser Remote Playback (Chromecast / AirPlay)</span>
            </Button>

            <div className="border-t border-border pt-3">
              <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Your Devices
              </div>
              {loadingDevices ? (
                <div className="flex justify-center py-4">
                  <Spinner className="size-4" />
                </div>
              ) : castDevices.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border p-3 text-center text-xs text-muted-foreground">
                  No other active devices found. Open IRIS on another device to continue playback there.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {castDevices.map((dev) => (
                    <button
                      key={dev.id}
                      type="button"
                      onClick={() => void handleContinueOnDevice(dev.id, dev.deviceName)}
                      className="flex w-full items-center justify-between gap-2 rounded-lg border border-border p-2.5 text-left text-xs hover:bg-accent"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        {dev.clientType === "mobile" ? (
                          <IconDeviceMobile className="size-4 shrink-0 text-muted-foreground" />
                        ) : (
                          <IconDeviceDesktop className="size-4 shrink-0 text-muted-foreground" />
                        )}
                        <div className="min-w-0">
                          <div className="truncate font-medium">{dev.deviceName}</div>
                          <div className="text-[11px] text-muted-foreground capitalize">{dev.clientType}</div>
                        </div>
                      </div>
                      <Badge variant="secondary" className="shrink-0">
                        Continue here
                      </Badge>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
