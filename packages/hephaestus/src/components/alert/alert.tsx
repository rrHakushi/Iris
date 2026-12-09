"use client"

import * as React from "react"
import { IconX } from "../../icons"
import { cva } from "class-variance-authority"
import type { VariantProps } from "class-variance-authority"

import { cn } from "../../lib/utils"
import type { PriorityColor } from "../../types"
import { AlertContext } from "./alert-context"
import type { AlertContextValue } from "./alert-context"
import { Button } from "../button/button"
import type { ButtonBorderRadius } from "../button-group/button-group-context"

/**
 * Surface effect options supported by {@link Alert}.
 */
export type AlertEffect = "none" | "frost" | "blur"

/**
 * Class-variance-authority definition for {@link Alert}.
 */
export const alertVariants = cva(
  "relative flex w-full items-start gap-2.5 overflow-hidden border p-3 text-start transition-all duration-150",
  {
    variants: {
      priority: {
        low: "[--alert-bg:var(--color-priority-low-vibrant)] border-(--color-priority-low-vibrant) bg-(--alert-bg) text-white",
        medium:
          "[--alert-bg:var(--color-priority-medium-vibrant)] border-(--color-priority-medium-vibrant) bg-(--alert-bg) text-[#09090b]",
        high: "[--alert-bg:var(--color-priority-high-vibrant)] border-(--color-priority-high-vibrant) bg-(--alert-bg) text-[#09090b]",
        higher:
          "[--alert-bg:var(--color-priority-higher-vibrant)] border-(--color-priority-higher-vibrant) bg-(--alert-bg) text-white",
        ultra:
          "[--alert-bg:var(--color-priority-ultra-vibrant)] border-(--color-priority-ultra-vibrant) bg-(--alert-bg) text-white",
        extreme:
          "[--alert-bg:var(--color-priority-extreme-vibrant)] border-(--color-priority-extreme-vibrant) bg-(--alert-bg) text-white",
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
          "bg-(--frost-bg) text-foreground shadow-(--frost-highlight) backdrop-blur-(--frost-blur) backdrop-saturate-(--frost-saturate)",
        blur: "bg-[color-mix(in_srgb,var(--alert-bg)_60%,transparent)] backdrop-blur-(--blur-med)",
      },
    },
    defaultVariants: {
      priority: "low",
      borderRadius: "m",
      effect: "none",
    },
  }
)

/**
 * Props for {@link Alert}.
 */
export interface AlertProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof alertVariants> {
  /** Priority severity controlling vibrant color tokens, ARIA role, and default icon. Defaults to `"low"`. */
  priority?: PriorityColor
  /** Auto-dismiss timeout in milliseconds. Omit or pass `<= 0` for persistent alerts. */
  duration?: number
  /** Callback invoked when the alert is dismissed manually or after `duration` elapses. */
  onClose?: () => void
  /** Shows the default icon close button. Defaults to `true` when `onClose` is provided. */
  closable?: boolean
  /** Accessible label for the close button. Defaults to `"Close alert"`. */
  closeLabel?: string
  /** Controlled visibility state. When omitted, visibility is managed internally. */
  open?: boolean
  /** Initial visibility state for uncontrolled usage. Defaults to `true`. */
  defaultOpen?: boolean
  /** Corner radius token. Defaults to `"m"`. */
  borderRadius?: ButtonBorderRadius
  /** Optional glass/blur surface effect. Defaults to `"none"`. */
  effect?: AlertEffect
  /** Pauses the `duration` countdown while hovering or focusing the alert. Defaults to `true`. */
  pauseOnHover?: boolean
  /** Displays a bottom countdown bar when `duration` is active. Defaults to `true`. */
  showProgress?: boolean
  /** Ref forwarded to the root `<div>` element. */
  ref?: React.Ref<HTMLDivElement>
}

function useAlertCountdown({
  isOpen,
  duration,
  isPaused,
  dismiss,
}: {
  isOpen: boolean
  duration?: number
  isPaused: boolean
  dismiss: () => void
}) {
  const remainingRef = React.useRef<number>(duration ?? 0)
  const startedAtRef = React.useRef<number>(0)

  React.useEffect(() => {
    remainingRef.current = duration ?? 0
  }, [duration, isOpen])

  React.useEffect(() => {
    if (!isOpen || !duration || duration <= 0 || isPaused) {
      return undefined
    }

    startedAtRef.current = Date.now()
    const timeout = window.setTimeout(() => {
      dismiss()
    }, remainingRef.current)

    return () => {
      window.clearTimeout(timeout)
      const elapsed = Date.now() - startedAtRef.current
      remainingRef.current = Math.max(0, remainingRef.current - elapsed)
    }
  }, [isOpen, duration, isPaused, dismiss])
}

function AlertCloseButton({
  closeLabel,
  onDismiss,
  duration,
  isPaused,
}: {
  closeLabel: string
  onDismiss: () => void
  duration?: number
  isPaused: boolean
}) {
  const hasDuration = duration !== undefined && duration > 0

  return (
    <Button
      variant="icon"
      size="xs"
      aria-label={closeLabel}
      onClick={onDismiss}
      className="relative ms-auto shrink-0 text-current hover:bg-black/15 hover:text-current"
    >
      <IconX />
      {hasDuration ? (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="pointer-events-none absolute inset-0 size-full -rotate-90"
        >
          <circle
            cx="12"
            cy="12"
            r="10"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.22"
            strokeWidth="2"
          />
          <circle
            cx="12"
            cy="12"
            r="10"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="62.83"
            className="alert-countdown-ring"
            style={{
              animationDuration: `${duration}ms`,
              animationPlayState: isPaused ? "paused" : "running",
            }}
          />
        </svg>
      ) : null}
    </Button>
  )
}

/**
 * Priority-driven notification banner using vibrant priority colors, timed auto-dismiss (`duration`)
 * rendered on the close button, `onClose` callbacks, and composable subcomponents.
 * Alerts containing {@link AlertControls} actions are automatically kept persistent.
 *
 * @example
 * ```tsx
 * <Alert priority="high" duration={5000} onClose={() => console.log("closed")}>
 *   <AlertIcon />
 *   <div className="min-w-0 flex-1 space-y-0.5">
 *     <AlertHeader>Deployment ready</AlertHeader>
 *     <AlertBody>Build #42 passed all checks.</AlertBody>
 *     <AlertControls>
 *       <Button size="xs" variant="outline">Inspect</Button>
 *     </AlertControls>
 *   </div>
 * </Alert>
 * ```
 */
export function Alert({
  className,
  priority = "low",
  duration,
  onClose,
  closable,
  closeLabel = "Close alert",
  open,
  defaultOpen = true,
  borderRadius = "m",
  effect = "none",
  pauseOnHover = true,
  children,
  onMouseEnter,
  onMouseLeave,
  onFocus,
  onBlur,
  ref,
  ...props
}: AlertProps) {
  const [internalOpen, setInternalOpen] = React.useState(defaultOpen)
  const [isPaused, setIsPaused] = React.useState(false)
  const [hasControls, setHasControls] = React.useState(false)
  const isControlled = open !== undefined
  const isOpen = isControlled ? open : internalOpen

  const effectiveDuration = hasControls ? undefined : duration

  const dismiss = React.useCallback(() => {
    if (!isControlled) {
      setInternalOpen(false)
    }
    onClose?.()
  }, [isControlled, onClose])

  useAlertCountdown({ isOpen, duration: effectiveDuration, isPaused, dismiss })

  const showCloseButton = closable ?? Boolean(onClose)

  const contextValue = React.useMemo<AlertContextValue>(
    () => ({
      priority,
      duration: effectiveDuration,
      isPaused,
      dismiss,
      canDismiss: showCloseButton || !isControlled,
      setHasControls,
    }),
    [priority, effectiveDuration, isPaused, dismiss, showCloseButton, isControlled]
  )

  if (!isOpen) {
    return null
  }

  const ariaRole =
    priority === "high" || priority === "higher" || priority === "ultra" || priority === "extreme"
      ? "alert"
      : "status"

  const setPausedIfTimed = (paused: boolean) => {
    if (pauseOnHover && effectiveDuration && effectiveDuration > 0) setIsPaused(paused)
  }

  return (
    <AlertContext.Provider value={contextValue}>
      <div
        ref={ref}
        role={ariaRole}
        data-slot="alert"
        data-priority={priority}
        className={cn(alertVariants({ priority, borderRadius, effect }), className)}
        onMouseEnter={(e) => {
          setPausedIfTimed(true)
          onMouseEnter?.(e)
        }}
        onMouseLeave={(e) => {
          setPausedIfTimed(false)
          onMouseLeave?.(e)
        }}
        onFocus={(e) => {
          setPausedIfTimed(true)
          onFocus?.(e)
        }}
        onBlur={(e) => {
          setPausedIfTimed(false)
          onBlur?.(e)
        }}
        {...props}
      >
        {children}

        {showCloseButton ? (
          <AlertCloseButton
            closeLabel={closeLabel}
            onDismiss={dismiss}
            duration={effectiveDuration}
            isPaused={isPaused}
          />
        ) : null}
      </div>
    </AlertContext.Provider>
  )
}
