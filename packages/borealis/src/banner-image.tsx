"use client"

import React from "react"
import { cn } from "@NamelessLiberty/hephaestus"

export interface BannerImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, "className"> {
  /** Image source URL. */
  src: string
  /** Accessible alternative text. */
  alt: string
  /** Optional class name applied to the outer container. */
  className?: string
  /** Optional class name applied to the foreground full-banner `<img>`. */
  imgClassName?: string
  /**
   * Renders a blurred ambient copy of the banner behind the contained foreground
   * image so any letterbox/pillarbox space blends naturally. Defaults to `true`.
   */
  backdrop?: boolean
}

/**
 * Renders the full banner image scaled down to fit its container without cropping,
 * ensuring identical banner content is visible across all sizes and aspect ratios.
 */
export function BannerImage({
  src,
  alt,
  className,
  imgClassName,
  backdrop = true,
  ...imgProps
}: BannerImageProps): React.JSX.Element {
  return (
    <div className={cn("relative size-full overflow-hidden bg-(--surface)", className)}>
      {backdrop && (
        <img
          src={src}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 size-full scale-110 object-cover object-center opacity-50 blur-2xl select-none"
        />
      )}
      <img
        src={src}
        alt={alt}
        className={cn("relative z-1 size-full object-contain object-center", imgClassName)}
        {...imgProps}
      />
    </div>
  )
}
