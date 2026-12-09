"use client"

import * as React from "react"

import { cn } from "../../lib/utils"
import { useCarousel } from "./carousel-context"

/**
 * Props accepted by {@link CarouselItem}.
 */
export type CarouselItemProps = React.ComponentPropsWithoutRef<"div">

/**
 * Individual slide container rendered inside {@link CarouselContent}.
 */
export function CarouselItem({ className, ...props }: CarouselItemProps) {
  const { opts } = useCarousel()
  const align = opts?.align ?? "start"

  const snapAlignClass =
    align === "center"
      ? "snap-center"
      : align === "end"
        ? "snap-end"
        : "snap-start"

  return (
    <div
      role="group"
      aria-roledescription="slide"
      data-slot="carousel-item"
      className={cn(
        "min-w-0 shrink-0 grow-0 basis-full",
        snapAlignClass,
        className
      )}
      {...props}
    />
  )
}
