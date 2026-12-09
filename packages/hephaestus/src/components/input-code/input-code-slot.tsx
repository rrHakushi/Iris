"use client"

import * as React from "react"
import { cva } from "class-variance-authority"

import { cn } from "../../lib/utils"
import { useInputCode } from "./input-code-context"

const codeSlotVariants = cva(
  [
    "relative flex items-center justify-center border-y border-e border-(--border) bg-(--surface) font-mono font-medium text-(--foreground)",
    "transition-[border-color,box-shadow,background-color] duration-150 outline-none select-none",
    "first:border-s",
    "data-[active=true]:z-10 data-[active=true]:border-(--color-primary-vibrant) data-[keyboard-focus=true]:ring-2 data-[keyboard-focus=true]:ring-[color-mix(in_srgb,var(--color-primary-vibrant)_25%,transparent)]",
    "aria-invalid:border-(--color-negative-vibrant) data-[active=true]:aria-invalid:ring-2 data-[active=true]:aria-invalid:ring-[color-mix(in_srgb,var(--color-negative-vibrant)_25%,transparent)]",
  ].join(" "),
  {
    variants: {
      size: {
        s: "size-8 text-sm",
        m: "size-10 text-base",
        l: "size-12 text-lg",
      },
      borderRadius: {
        none: "first:rounded-s-(--radius-none) last:rounded-e-(--radius-none)",
        s: "first:rounded-s-(--radius-sm) last:rounded-e-(--radius-sm)",
        m: "first:rounded-s-(--radius-md) last:rounded-e-(--radius-md)",
        l: "first:rounded-s-(--radius-lg) last:rounded-e-(--radius-lg)",
        xl: "first:rounded-s-(--radius-xlg) last:rounded-e-(--radius-xlg)",
      },
    },
    defaultVariants: {
      size: "m",
      borderRadius: "m",
    },
  }
)

/**
 * Props accepted by {@link InputCodeSlot}.
 */
export interface InputCodeSlotProps extends React.ComponentPropsWithoutRef<"div"> {
  /** Zero-based character index within the parent {@link InputCode}. */
  index: number
}

/**
 * Visual character cell inside an {@link InputCodeGroup}.
 */
export function InputCodeSlot({ index, className, ...props }: InputCodeSlotProps) {
  const { slots, size, borderRadius, invalid, isKeyboardFocused } = useInputCode()
  const slot = slots[index]
  const char = slot?.char ?? null
  const isActive = slot?.isActive ?? false
  const hasFakeCaret = slot?.hasFakeCaret ?? false

  return (
    <div
      data-slot="input-code-slot"
      data-active={isActive ? "true" : "false"}
      data-keyboard-focus={isActive && isKeyboardFocused ? "true" : undefined}
      aria-invalid={invalid || undefined}
      className={cn(codeSlotVariants({ size, borderRadius }), className)}
      {...props}
    >
      {char}
      {hasFakeCaret ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="h-4 w-px animate-caret-blink bg-(--foreground)" />
        </div>
      ) : null}
    </div>
  )
}
