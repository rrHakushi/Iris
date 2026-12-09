import * as React from "react"
import { Card, type CardProps } from "@NamelessLiberty/hephaestus"
import { cn } from "@workspace/ui/lib/utils"

export type GlassCardVariant = "normal" | "tinted"

export interface GlassCardProps extends Omit<CardProps, "variant" | "effect"> {
  variant?: GlassCardVariant
}

/**
 * Glassmorphic surface container for Borealis media pages.
 * Backed by Hephaestus {@link Card} with `effect="frost"`.
 */
export function GlassCard({ variant = "normal", className, ...props }: GlassCardProps) {
  return (
    <Card
      data-slot="glass-card"
      data-variant={variant}
      variant="default"
      size="m"
      borderRadius="xl"
      effect="frost"
      className={cn(
        "gap-0 py-0",
        variant === "normal" && "bg-[color-mix(in_srgb,var(--surface)_75%,transparent)] shadow-(--shadow-sm)",
        className
      )}
      {...props}
    />
  )
}
