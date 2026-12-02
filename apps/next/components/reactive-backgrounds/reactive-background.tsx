"use client"

import dynamic from "next/dynamic"
import type { ReactiveBackgroundProps } from "./reactive-background-impl"

export type {
  ReactiveSurfaceLayout,
  ColorOptions,
  ViewOptions,
  LightingMode,
  LightTintPreset,
  LightingOptions,
  ImageFilterPreset,
  ReactiveBackgroundVariantProps,
  ReactiveBackgroundProps,
} from "./reactive-background-impl"

export const ReactiveBackground = dynamic<ReactiveBackgroundProps>(
  () => import("./reactive-background-impl").then((m) => m.ReactiveBackground),
  { ssr: false }
)
