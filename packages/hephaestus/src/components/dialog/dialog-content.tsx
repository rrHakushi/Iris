"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { cva } from "class-variance-authority"
import type { VariantProps } from "class-variance-authority"

import { getNearestTheme } from "../../hooks/use-nearest-theme"
import { cn } from "../../lib/utils"
import type { ButtonBorderRadius } from "../button-group/button-group-context"
import { useDialog } from "./dialog-context"
import type { DialogEffect, DialogSize } from "./dialog-context"

/**
 * Class-variance-authority definition for {@link DialogContent} surface styling.
 */
export const dialogContentVariants = cva(
  "alert-enter relative z-10 flex w-full flex-col gap-3 border border-(--border) bg-(--surface) p-4 text-(--surface-foreground) shadow-(--shadow-lg) outline-none",
  {
    variants: {
      size: {
        xs: "max-w-[16rem]",
        s: "max-w-[20rem]",
        m: "max-w-[24rem]",
        l: "max-w-[30rem]",
        xl: "max-w-[38rem]",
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
          "border border-(--frost-border) bg-(--frost-bg) shadow-(--frost-highlight) [backdrop-filter:blur(var(--frost-blur))_saturate(var(--frost-saturate))]",
        blur: "bg-[color-mix(in_srgb,var(--surface)_60%,transparent)] [backdrop-filter:blur(var(--blur-med))]",
      },
    },
    defaultVariants: {
      size: "m",
      borderRadius: "l",
      effect: "none",
    },
  }
)

/**
 * Props for {@link DialogContent}.
 */
export interface DialogContentProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof dialogContentVariants> {
  /** Maximum width preset of the dialog panel. Defaults to `"m"`. */
  size?: DialogSize
  /** Corner radius token. Defaults to `"l"`. */
  borderRadius?: ButtonBorderRadius
  /** Optional surface glass/blur effect. Defaults to `"none"`. */
  effect?: DialogEffect
  /** Optional class names applied to the backdrop overlay. */
  overlayClassName?: string
  /** Ref forwarded to the dialog panel `<div>` element. */
  ref?: React.Ref<HTMLDivElement>
}

function useDialogEffects({
  open,
  closeOnEscape,
  onClose,
}: {
  open: boolean
  closeOnEscape: boolean
  onClose: () => void
}) {
  React.useEffect(() => {
    if (!open) return undefined

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"

    const handleKeyDown = (event: KeyboardEvent) => {
      if (closeOnEscape && event.key === "Escape") {
        event.stopPropagation()
        onClose()
      }
    }

    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [open, closeOnEscape, onClose])
}

/**
 * Portal-rendered modal panel for {@link Dialog} with backdrop overlay,
 * `Escape` key & backdrop-click dismissal, and body scroll lock.
 *
 * @example
 * ```tsx
 * <DialogContent size="l" effect="frost">
 *   <DialogHeader>
 *     <DialogTitle>Settings</DialogTitle>
 *   </DialogHeader>
 * </DialogContent>
 * ```
 */
export function DialogContent({
  className,
  overlayClassName,
  size = "m",
  borderRadius = "l",
  effect = "none",
  children,
  ref,
  ...props
}: DialogContentProps) {
  const { open, setOpen, closeOnBackdropClick, closeOnEscape, titleId, descriptionId } =
    useDialog()
  const anchorRef = React.useRef<HTMLSpanElement>(null)
  const [portalTarget, setPortalTarget] = React.useState<Element | null>(null)

  React.useEffect(() => {
    const parentDialog = anchorRef.current?.closest('[role="dialog"]')
    setPortalTarget(parentDialog ?? document.body)
  }, [])

  const handleClose = React.useCallback(() => setOpen(false), [setOpen])
  useDialogEffects({ open, closeOnEscape, onClose: handleClose })

  return (
    <>
      <span ref={anchorRef} hidden />
      {portalTarget && open
        ? createPortal(
            <div
              data-slot="dialog-portal"
              data-theme={getNearestTheme()}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              className="fixed inset-0 z-[100] flex items-center justify-center p-4"
            >
              <div
                aria-hidden="true"
                data-slot="dialog-overlay"
                className={cn(
                  "fixed inset-0 transition-opacity duration-200",
                  effect === "none" ? "bg-black/60 backdrop-blur-xs" : "bg-black/35",
                  overlayClassName
                )}
                onClick={closeOnBackdropClick ? handleClose : undefined}
              />

              <div
                ref={ref}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                aria-describedby={descriptionId}
                data-slot="dialog-content"
                data-size={size}
                className={cn(dialogContentVariants({ size, borderRadius, effect }), className)}
                {...props}
              >
                {children}
              </div>
            </div>,
            portalTarget
          )
        : null}
    </>
  )
}
