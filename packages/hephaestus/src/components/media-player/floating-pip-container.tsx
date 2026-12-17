"use client"

import React, { useCallback, useEffect, useRef, useState } from "react"
import { IconGripVertical, IconMaximize, IconX } from "../../icons"
import { cn } from "../../lib/utils"

export interface FloatingPipContainerProps {
  title: string
  subtitle?: string
  onExpand: () => void
  onClose: () => void
  children: React.ReactNode
  className?: string
}

const MIN_WIDTH = 300
const MIN_HEIGHT = 170
const DEFAULT_WIDTH = 440
const DEFAULT_HEIGHT = 248

export function FloatingPipContainer({
  title,
  subtitle,
  onExpand,
  onClose,
  children,
  className,
}: FloatingPipContainerProps) {
  const [pos, setPos] = useState<{ x: number; y: number }>(() => {
    if (typeof window === "undefined") return { x: 24, y: 24 }
    return {
      x: Math.max(16, window.innerWidth - DEFAULT_WIDTH - 24),
      y: Math.max(48, window.innerHeight - DEFAULT_HEIGHT - 24),
    }
  })
  const [size, setSize] = useState<{ width: number; height: number }>({
    width: DEFAULT_WIDTH,
    height: DEFAULT_HEIGHT,
  })

  const dragStateRef = useRef<{
    mode: "drag" | "resize"
    startX: number
    startY: number
    origX: number
    origY: number
    origW: number
    origH: number
  } | null>(null)

  const clampToViewport = useCallback((x: number, y: number, width: number, height: number) => {
    if (typeof window === "undefined") return { x, y, width, height }
    const maxW = Math.max(MIN_WIDTH, window.innerWidth - 24)
    const maxH = Math.max(MIN_HEIGHT, window.innerHeight - 56)
    const w = Math.max(MIN_WIDTH, Math.min(width, maxW))
    const h = Math.max(MIN_HEIGHT, Math.min(height, maxH))
    const cx = Math.max(8, Math.min(x, window.innerWidth - w - 8))
    const cy = Math.max(40, Math.min(y, window.innerHeight - h - 8))
    return { x: cx, y: cy, width: w, height: h }
  }, [])

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const ds = dragStateRef.current
      if (!ds) return
      const dx = e.clientX - ds.startX
      const dy = e.clientY - ds.startY

      if (ds.mode === "drag") {
        const clamped = clampToViewport(ds.origX + dx, ds.origY + dy, ds.origW, ds.origH)
        setPos({ x: clamped.x, y: clamped.y })
      } else {
        const clamped = clampToViewport(ds.origX, ds.origY, ds.origW + dx, ds.origH + dy)
        setSize({ width: clamped.width, height: clamped.height })
      }
    }

    const onPointerUp = () => {
      dragStateRef.current = null
    }

    window.addEventListener("pointermove", onPointerMove)
    window.addEventListener("pointerup", onPointerUp)
    return () => {
      window.removeEventListener("pointermove", onPointerMove)
      window.removeEventListener("pointerup", onPointerUp)
    }
  }, [clampToViewport])

  const startDrag = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button")) return
    e.preventDefault()
    dragStateRef.current = {
      mode: "drag",
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
      origW: size.width,
      origH: size.height,
    }
  }

  const startResize = (e: React.PointerEvent) => {
    e.preventDefault()
    e.stopPropagation()
    dragStateRef.current = {
      mode: "resize",
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
      origW: size.width,
      origH: size.height,
    }
  }

  return (
    <div
      style={{ left: pos.x, top: pos.y, width: size.width, height: size.height }}
      className={cn(
        "group fixed z-50 flex flex-col overflow-hidden rounded-xl border border-white/20 bg-black shadow-2xl",
        className
      )}
    >
      {/* Draggable Title Bar */}
      <div
        onPointerDown={startDrag}
        className="flex h-8 shrink-0 cursor-grab items-center justify-between gap-2 border-b border-white/10 bg-zinc-950/95 px-2.5 text-white active:cursor-grabbing"
      >
        <div className="flex min-w-0 items-center gap-1.5">
          <IconGripVertical className="size-3.5 shrink-0 text-white/40" />
          <span className="truncate text-xs font-medium">{title}</span>
          {subtitle && <span className="hidden truncate text-[11px] text-white/55 sm:inline">· {subtitle}</span>}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onExpand}
            title="Expand to Theater"
            aria-label="Expand player"
            className="inline-flex size-6 items-center justify-center rounded-md text-white/80 hover:bg-white/15 hover:text-white"
          >
            <IconMaximize className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            title="Close Mini-Player"
            aria-label="Close Mini-Player"
            className="inline-flex size-6 items-center justify-center rounded-md text-white/80 hover:bg-red-500/80 hover:text-white"
          >
            <IconX className="size-3.5" />
          </button>
        </div>
      </div>

      {/* Video + Full Controls Content */}
      <div className="relative min-h-0 flex-1 bg-black">
        {children}

        {/* Bottom-Right Resize Handle */}
        <div
          onPointerDown={startResize}
          title="Drag to resize"
          className="absolute bottom-0 right-0 z-40 size-4 cursor-nwse-resize"
        >
          <svg viewBox="0 0 16 16" className="size-full text-white/50 hover:text-white">
            <path d="M14 6L6 14M14 10L10 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </div>
      </div>
    </div>
  )
}
