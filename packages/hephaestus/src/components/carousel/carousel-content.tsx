"use client"

import * as React from "react"

import { cn } from "../../lib/utils"
import { useCarousel } from "./carousel-context"

/**
 * Props accepted by {@link CarouselContent}.
 */
export type CarouselContentProps = React.ComponentPropsWithoutRef<"div"> & {
  /** Optional class name applied to the outer scrollable viewport container. */
  viewportClassName?: string
}

/**
 * Scroll-snap viewport and flex slide track for {@link CarouselItem} elements.
 */
export function CarouselContent({
  className,
  viewportClassName,
  ...props
}: CarouselContentProps) {
  const { viewportRef, trackRef, orientation } = useCarousel()

  return (
    <div
      ref={viewportRef}
      data-slot="carousel-content"
      className={cn(
        "overflow-hidden scroll-smooth",
        orientation === "horizontal"
          ? "overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          : "overflow-y-auto snap-y snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        viewportClassName
      )}
    >
      <div
        ref={trackRef}
        className={cn(
          "flex gap-4",
          orientation === "vertical" && "h-full flex-col",
          className
        )}
        {...props}
      />
    </div>
  )
}
