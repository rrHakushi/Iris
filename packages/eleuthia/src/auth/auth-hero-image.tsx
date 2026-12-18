"use client"

import React from "react"
import dynamic from "next/dynamic"
import { cn } from "@NamelessLiberty/hephaestus"
import type { ImageFilterPreset, LightingOptions, ReactiveBackgroundVariantProps, ViewOptions } from "@/components/reactive-backgrounds/reactive-background"

const LazyCancerBackground = dynamic(() => import("@/components/reactive-backgrounds/cancer").then((mod) => mod.CancerBackground), { ssr: false })

export const DEFAULT_AUTH_HERO_VIEW_OPTIONS: ViewOptions = {
  enabled: true,
  anchor: "bottom-right",
  zoom: 165,
  panX: 12,
  panY: 0,
  rotation: 0,
  tiltX: 0,
  tiltY: -8,
  flipX: false,
}

export const DEFAULT_AUTH_HERO_LIGHTING_OPTIONS: LightingOptions = {
  enabled: true,
  ambient: 100,
  mode: "hover",
  focusX: 55,
  focusY: 25,
  radius: 42,
  softness: 65,
  intensity: 140,
  tint: "white",
}

export interface AuthHeroImageProps extends React.ComponentPropsWithoutRef<"div"> {
  /** Whether the reactive background is rendered. Defaults to `true`. */
  enabled?: boolean
  /** Whether the background animates. Defaults to `true`. */
  animated?: boolean
  /** Animation playback rate percentage. Defaults to `100`. */
  playbackRate?: number
  /** Image filter preset. Defaults to `"none"`. */
  imageFilter?: ImageFilterPreset
  /** Camera/view options merged with defaults. */
  viewOptions?: Partial<ViewOptions>
  /** Lighting options merged with defaults. */
  lightingOptions?: Partial<LightingOptions>
  /** Additional props passed directly to {@link CancerBackground}. */
  backgroundProps?: Partial<ReactiveBackgroundVariantProps>
  /** Whether to render the subtle vignette overlay. Defaults to `true`. */
  showVignette?: boolean
  /** Optional class name for the vignette overlay. */
  vignetteClassName?: string
  /** Media query string controlling when the reactive stage mounts. Defaults to `"(min-width: 768px)"`. */
  mediaQuery?: string
  /** Optional custom hero content replacing the default reactive background. */
  children?: React.ReactNode
}

/**
 * Desktop-only lazy-loaded reactive Cancer hero stage.
 * Avoids loading Three.js and texture assets on mobile viewports (< 768px) by default.
 */
export function AuthHeroImage({
  enabled = true,
  animated = true,
  playbackRate = 100,
  imageFilter = "none",
  viewOptions,
  lightingOptions,
  backgroundProps,
  showVignette = true,
  vignetteClassName,
  mediaQuery = "(min-width: 768px)",
  children,
  className,
  ...props
}: AuthHeroImageProps) {
  const [matchesViewport, setMatchesViewport] = React.useState(false)

  React.useEffect(() => {
    if (!enabled) {
      setMatchesViewport(false)
      return
    }
    const mq = window.matchMedia(mediaQuery)
    const updateMatch = () => setMatchesViewport(mq.matches)

    updateMatch()
    mq.addEventListener("change", updateMatch)
    return () => mq.removeEventListener("change", updateMatch)
  }, [enabled, mediaQuery])

  const mergedViewOptions = React.useMemo(() => ({ ...DEFAULT_AUTH_HERO_VIEW_OPTIONS, ...viewOptions }), [viewOptions])

  const mergedLightingOptions = React.useMemo(() => ({ ...DEFAULT_AUTH_HERO_LIGHTING_OPTIONS, ...lightingOptions }), [lightingOptions])

  return (
    <div className={cn("bg-black md:block relative hidden overflow-hidden border-s border-(--border)/50 select-none", className)} {...props}>
      {children ? (
        children
      ) : enabled && matchesViewport ? (
        <div className="inset-0 absolute">
          <LazyCancerBackground className="h-full w-full" animated={animated} playbackRate={playbackRate} imageFilter={imageFilter} viewOptions={mergedViewOptions} lightingOptions={mergedLightingOptions} {...backgroundProps} />
        </div>
      ) : null}

      {showVignette && <div className={cn("inset-0 from-black/70 to-black/20 pointer-events-none absolute bg-gradient-to-t via-transparent", vignetteClassName)} />}
    </div>
  )
}
