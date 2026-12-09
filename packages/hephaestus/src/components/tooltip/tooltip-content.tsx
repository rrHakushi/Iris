"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { cva } from "class-variance-authority"
import type { VariantProps } from "class-variance-authority"

import { getNearestTheme } from "../../hooks/use-nearest-theme"
import { cn } from "../../lib/utils"
import { useTooltip } from "./tooltip-context"
import type {
  TooltipAlign,
  TooltipBorderRadius,
  TooltipEffect,
  TooltipSide,
  TooltipVariant,
} from "./tooltip-context"

const DEFAULT_OFFSET = 8
const VIEWPORT_PADDING = 8
const HALF_DIVISOR = 2

/**
 * Class-variance-authority definition for {@link TooltipContent}.
 */
export const tooltipContentVariants = cva(
  [
    "pointer-events-none fixed z-[10050] inline-flex w-fit max-w-xs items-center gap-1.5 px-3 py-1.5 text-xs font-medium shadow-(--shadow-md)",
    "alert-enter",
  ].join(" "),
  {
    variants: {
      variant: {
        inverted: "bg-(--foreground) text-(--background)",
        default:
          "border border-(--border) bg-(--surface) text-(--foreground)",
      },
      borderRadius: {
        none: "rounded-(--radius-none)",
        s: "rounded-(--radius-sm)",
        m: "rounded-(--radius-md)",
        l: "rounded-(--radius-lg)",
        xl: "rounded-(--radius-xlg)",
      },
      effect: {
        none: "",
        frost:
          "border border-(--frost-border) bg-(--frost-bg)! text-(--foreground)! shadow-(--frost-highlight) [backdrop-filter:blur(var(--frost-blur))_saturate(var(--frost-saturate))]",
        blur: "bg-[color-mix(in_srgb,var(--surface)_60%,transparent)]! text-(--foreground)! [backdrop-filter:blur(var(--blur-med))]",
      },
    },
    defaultVariants: {
      variant: "inverted",
      borderRadius: "m",
      effect: "none",
    },
  }
)

function computeTooltipCoords(
  trigger: HTMLElement,
  content: HTMLElement,
  side: TooltipSide,
  align: TooltipAlign,
  offset: number
) {
  const tRect = trigger.getBoundingClientRect()
  const cRect = content.getBoundingClientRect()
  const isRtl = getComputedStyle(trigger).direction === "rtl"

  let top: number
  let left: number

  if (side === "top" || side === "bottom") {
    top =
      side === "top"
        ? tRect.top - cRect.height - offset
        : tRect.bottom + offset
    if (side === "top" && top < VIEWPORT_PADDING) {
      top = tRect.bottom + offset
    } else if (
      side === "bottom" &&
      top + cRect.height > window.innerHeight - VIEWPORT_PADDING
    ) {
      top = tRect.top - cRect.height - offset
    }

    if (align === "center") {
      left = tRect.left + (tRect.width - cRect.width) / HALF_DIVISOR
    } else if ((align === "end" && !isRtl) || (align === "start" && isRtl)) {
      left = tRect.right - cRect.width
    } else {
      left = tRect.left
    }
  } else {
    left =
      side === "left"
        ? tRect.left - cRect.width - offset
        : tRect.right + offset
    if (side === "left" && left < VIEWPORT_PADDING) {
      left = tRect.right + offset
    } else if (
      side === "right" &&
      left + cRect.width > window.innerWidth - VIEWPORT_PADDING
    ) {
      left = tRect.left - cRect.width - offset
    }

    if (align === "center") {
      top = tRect.top + (tRect.height - cRect.height) / HALF_DIVISOR
    } else if (align === "end") {
      top = tRect.bottom - cRect.height
    } else {
      top = tRect.top
    }
  }

  return {
    top: Math.max(
      VIEWPORT_PADDING,
      Math.min(top, window.innerHeight - cRect.height - VIEWPORT_PADDING)
    ),
    left: Math.max(
      VIEWPORT_PADDING,
      Math.min(left, window.innerWidth - cRect.width - VIEWPORT_PADDING)
    ),
  }
}

/**
 * Props accepted by {@link TooltipContent}.
 */
export type TooltipContentProps = React.ComponentPropsWithoutRef<"div"> &
  VariantProps<typeof tooltipContentVariants> & {
    /** Preferred side relative to {@link TooltipTrigger}. Defaults to `"top"`. */
    side?: TooltipSide
    /** Alignment along the perpendicular axis. Defaults to `"center"`. */
    align?: TooltipAlign
    /** Pixel gap between trigger and tooltip. Defaults to `8`. */
    offset?: number
    /** Visual contrast variant. Defaults to `"inverted"`. */
    variant?: TooltipVariant
    /** Border radius token. Defaults to `"m"`. */
    borderRadius?: TooltipBorderRadius
    /** Surface glass/blur effect. Defaults to `"none"`. */
    effect?: TooltipEffect
    /** Renders a directional arrow pointing toward the trigger. Defaults to `true`. */
    showArrow?: boolean
  }

const ARROW_POSITION_BY_SIDE: Record<TooltipSide, string> = {
  top: "-bottom-1 start-1/2 -translate-x-1/2 rtl:translate-x-1/2",
  bottom: "-top-1 start-1/2 -translate-x-1/2 rtl:translate-x-1/2",
  left: "-end-1 top-1/2 -translate-y-1/2",
  right: "-start-1 top-1/2 -translate-y-1/2",
}

/**
 * Portal-rendered floating tooltip bubble anchored to {@link TooltipTrigger}.
 */
export function TooltipContent({
  className,
  side = "top",
  align = "center",
  offset = DEFAULT_OFFSET,
  variant = "inverted",
  borderRadius = "m",
  effect = "none",
  showArrow = true,
  style,
  children,
  ...props
}: TooltipContentProps) {
  const { open, triggerRef, tooltipId } = useTooltip()
  const contentRef = React.useRef<HTMLDivElement | null>(null)
  const [coords, setCoords] = React.useState<{
    top: number
    left: number
  } | null>(null)

  React.useLayoutEffect(() => {
    if (!open) {
      setCoords(null)
      return
    }
    const update = () => {
      if (triggerRef.current !== null && contentRef.current !== null) {
        setCoords(
          computeTooltipCoords(
            triggerRef.current,
            contentRef.current,
            side,
            align,
            offset
          )
        )
      }
    }
    update()
    window.addEventListener("resize", update)
    window.addEventListener("scroll", update, true)
    return () => {
      window.removeEventListener("resize", update)
      window.removeEventListener("scroll", update, true)
    }
  }, [open, side, align, offset, triggerRef])

  if (!open || typeof document === "undefined") {
    return null
  }

  return createPortal(
    <div
      ref={contentRef}
      id={tooltipId}
      role="tooltip"
      data-slot="tooltip-content"
      data-theme={getNearestTheme(triggerRef.current)}
      data-side={side}
      data-align={align}
      style={{
        top: coords?.top ?? 0,
        left: coords?.left ?? 0,
        visibility: coords !== null ? "visible" : "hidden",
        ...style,
      }}
      className={cn(
        tooltipContentVariants({ variant, borderRadius, effect }),
        className
      )}
      {...props}
    >
      {children}
      {showArrow && effect === "none" ? (
        <span
          aria-hidden="true"
          className={cn(
            "absolute size-2 rotate-45",
            variant === "inverted"
              ? "bg-(--foreground)"
              : "bg-(--surface) border border-(--border)",
            ARROW_POSITION_BY_SIDE[side]
          )}
        />
      ) : null}
    </div>,
    document.body
  )
}
