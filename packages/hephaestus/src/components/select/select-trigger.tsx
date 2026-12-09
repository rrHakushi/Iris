"use client"

import * as React from "react"
import { IconSelector } from "../../icons"
import { cva } from "class-variance-authority"
import type { VariantProps } from "class-variance-authority"

import { cn } from "../../lib/utils"
import { useSelect } from "./select-context"
import type { SelectBorderRadius, SelectEffect, SelectSize } from "./select-context"

/**
 * Class-variance-authority definition for {@link SelectTrigger}.
 */
export const selectTriggerVariants = cva(
  [
    "flex w-full cursor-pointer items-center justify-between gap-2 border border-(--border) bg-(--surface) bg-clip-padding",
    "text-start text-(--foreground) whitespace-nowrap transition-[color,background-color,border-color,box-shadow] duration-150 outline-none select-none",
    "hover:bg-(--accent)/50",
    "focus-visible:border-(--color-primary-vibrant) focus-visible:shadow-(--focus-ring)",
    "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
    "aria-invalid:border-(--color-negative-vibrant) aria-invalid:ring-2 aria-invalid:ring-[color-mix(in_srgb,var(--color-negative-vibrant)_25%,transparent)]",
  ].join(" "),
  {
    variants: {
      size: {
        s: "h-7 px-2.5 text-xs",
        m: "h-8 px-3 text-sm",
        l: "h-10 px-3.5 text-sm",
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
          "border-0 bg-(--frost-bg) shadow-(--frost-highlight) [backdrop-filter:blur(var(--frost-blur))_saturate(var(--frost-saturate))]",
        blur: "bg-[color-mix(in_srgb,var(--surface)_60%,transparent)] [backdrop-filter:blur(var(--blur-med))]",
      },
    },
    defaultVariants: {
      size: "m",
      borderRadius: "m",
      effect: "none",
    },
  }
)

/**
 * Props accepted by {@link SelectTrigger}.
 */
export interface SelectTriggerProps
  extends React.ComponentPropsWithoutRef<"button">,
    VariantProps<typeof selectTriggerVariants> {
  /** Trigger height and typography size. Defaults to `"m"`. */
  size?: SelectSize
  /** Border radius token. Defaults to `"m"`. */
  borderRadius?: SelectBorderRadius
  /** Surface effect. Defaults to `"none"`. */
  effect?: SelectEffect
  /** Whether to render the trailing selector icon. Defaults to `true`. */
  showIcon?: boolean
}

/**
 * Combobox button that opens or closes {@link SelectContent}.
 */
export function SelectTrigger({
  className,
  size = "m",
  borderRadius = "m",
  effect = "none",
  showIcon = true,
  disabled,
  onClick,
  children,
  ...props
}: SelectTriggerProps) {
  const { open, setOpen, disabled: selectDisabled, invalid, triggerRef } = useSelect()
  const isDisabled = disabled ?? selectDisabled

  return (
    <button
      ref={triggerRef}
      type="button"
      role="combobox"
      aria-controls=""
      aria-expanded={open}
      aria-invalid={invalid || undefined}
      disabled={isDisabled}
      data-slot="select-trigger"
      data-size={size}
      onClick={(e) => {
        onClick?.(e)
        if (!e.defaultPrevented) {
          setOpen(!open)
        }
      }}
      className={cn(selectTriggerVariants({ size, borderRadius, effect }), className)}
      {...props}
    >
      {children}
      {showIcon ? <IconSelector className="pointer-events-none size-4 shrink-0 text-(--color-dim-pastel)" /> : null}
    </button>
  )
}
