"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { IconExternalLink, IconWorld } from "../../icons"
import { cva } from "class-variance-authority"
import type { VariantProps } from "class-variance-authority"

import { cn } from "../../lib/utils"
import { Skeleton } from "../skeleton/skeleton"
import { Tooltip } from "../tooltip/tooltip"
import { TooltipContent } from "../tooltip/tooltip-content"
import { TooltipTrigger } from "../tooltip/tooltip-trigger"

/**
 * Resolved OpenGraph / link preview metadata for {@link RichLink}.
 */
export type RichLinkMetadata = {
  /** Page title. */
  title?: string
  /** Page summary or OpenGraph description. */
  description?: string
  /** Preview thumbnail or OpenGraph image URL. */
  image?: string
  /** Publisher or site name. */
  siteName?: string
  /** Site favicon URL. */
  favicon?: string
}

/**
 * Supported visual variants for {@link RichLink}.
 */
export type RichLinkVariant = "default" | "outline" | "filled" | "compact"

/**
 * Supported card layouts for {@link RichLink}.
 */
export type RichLinkLayout = "horizontal" | "vertical"

/**
 * Supported border radius tokens for {@link RichLink}.
 */
export type RichLinkBorderRadius = "none" | "s" | "m" | "l" | "xl"

/**
 * Supported CSS `object-position` presets for {@link RichLink} preview images.
 */
export type RichLinkImagePosition = "top" | "center" | "bottom" | "left" | "right"

/**
 * Supported placement of the preview image relative to text content in {@link RichLink}.
 */
export type RichLinkImagePlacement = "start" | "end"

/**
 * Supported aspect ratio presets for {@link RichLink} preview images (`"image"` fits natural aspect ratio, `"auto"` uses layout defaults, or pass any CSS `aspect-ratio` string like `"16/9"` or `"2/3"`).
 */
export type RichLinkImageRatio =
  | "auto"
  | "image"
  | "16/9"
  | "4/3"
  | "1/1"
  | "3/4"
  | "2/3"
  | (string & {})
/**
 * Supported surface effects for {@link RichLink}.
 */
export type RichLinkEffect = "none" | "frost" | "blur"

/**
 * Class-variance-authority definition for {@link RichLink}.
 */
export const richLinkVariants = cva(
  [
    "group/rich-link relative flex w-full min-w-0 overflow-hidden border text-start no-underline transition-all duration-150 outline-none",
    "focus-visible:shadow-(--focus-ring)",
    "hover:border-[color-mix(in_srgb,var(--color-primary-vibrant)_45%,var(--border))]",
  ].join(" "),
  {
    variants: {
      variant: {
        default:
          "border-(--border) bg-(--surface) text-(--foreground) shadow-(--shadow-sm) hover:bg-[color-mix(in_srgb,var(--surface)_92%,var(--foreground)_8%)]",
        outline:
          "border-(--border) bg-transparent text-(--foreground) hover:bg-(--accent)/50",
        filled:
          "border-transparent bg-(--accent) text-(--foreground) hover:bg-[color-mix(in_srgb,var(--accent)_88%,var(--foreground)_12%)]",
        compact:
          "border-(--border) bg-(--surface) text-(--foreground) hover:bg-(--accent)/40",
      },
      layout: {
        horizontal: "flex-col sm:flex-row sm:items-stretch",
        vertical: "flex-col",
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
        blur: "bg-[color-mix(in_srgb,var(--surface)_65%,transparent)] [backdrop-filter:blur(var(--blur-med))]",
      },
    },
    defaultVariants: {
      variant: "default",
      layout: "horizontal",
      borderRadius: "l",
      effect: "none",
    },
  }
)

function extractHostname(href: string): string {
  try {
    return new URL(href).hostname.replace(/^www\./, "")
  } catch {
    return href
  }
}

function isExternalHref(href: string): boolean {
  return href.startsWith("http://") || href.startsWith("https://")
}

function useRichLinkMetadata(
  href: string,
  hasInitialData: boolean,
  metadataEndpoint?: string,
  resolveMetadata?: (url: string) => Promise<RichLinkMetadata>
) {
  const [fetched, setFetched] = React.useState<RichLinkMetadata | null>(null)
  const [fetching, setFetching] = React.useState(false)

  React.useEffect(() => {
    if (
      hasInitialData ||
      (metadataEndpoint === undefined && resolveMetadata === undefined)
    ) {
      return
    }

    let cancelled = false
    setFetching(true)

    const load = async () => {
      try {
        if (resolveMetadata !== undefined) {
          const data = await resolveMetadata(href)
          if (!cancelled) {
            setFetched(data)
          }
          return
        }
        if (metadataEndpoint !== undefined) {
          const separator = metadataEndpoint.includes("?") ? "&" : "?"
          const res = await fetch(
            `${metadataEndpoint}${separator}url=${encodeURIComponent(href)}`
          )
          if (!res.ok) {
            return
          }
          const data = (await res.json()) as RichLinkMetadata
          if (!cancelled) {
            setFetched(data)
          }
        }
      } catch {
        // Gracefully fall back to href hostname when metadata fetch fails.
      } finally {
        if (!cancelled) {
          setFetching(false)
        }
      }
    }

    void load()

    return () => {
      cancelled = true
    }
  }, [href, hasInitialData, metadataEndpoint, resolveMetadata])

  return { fetched, fetching }
}

/**
 * Props accepted by {@link RichLink}.
 */
export type RichLinkProps = Omit<
  React.ComponentPropsWithoutRef<"a">,
  "title"
> &
  VariantProps<typeof richLinkVariants> & {
    /** Destination URL navigated to when clicked. */
    href: string
    /** Preview title (falls back to fetched metadata or hostname). */
    title?: string
    /** Preview description (falls back to fetched metadata). */
    description?: string
    /** Preview image / OpenGraph thumbnail URL. */
    image?: string
    /** Site or publisher name shown in the metadata row. */
    siteName?: string
    /** Site favicon URL. */
    favicon?: string
    /** Optional endpoint (`GET ?url=...`) returning {@link RichLinkMetadata} JSON. */
    metadataEndpoint?: string
    /** Optional custom async metadata resolver. */
    resolveMetadata?: (url: string) => Promise<RichLinkMetadata>
    /** Visual surface variant. Defaults to `"default"`. */
    variant?: RichLinkVariant
    /** Card orientation. Defaults to `"horizontal"`. */
    layout?: RichLinkLayout
    /** Border radius token. Defaults to `"l"`. */
    borderRadius?: RichLinkBorderRadius
    /** Surface glass/blur effect. Defaults to `"none"`. */
    effect?: RichLinkEffect
    /** Image crop alignment (`object-position`). Defaults to `"top"`. */
    imagePosition?: RichLinkImagePosition
    /** Placement of the image relative to the text content. Defaults to `"start"`. */
    imagePlacement?: RichLinkImagePlacement
    /** Aspect ratio of the preview image (`"auto"`, `"image"` to fit natural ratio, or a CSS `aspect-ratio` like `"16/9"` or `"2/3"`). Defaults to `"auto"`. */
    imageRatio?: RichLinkImageRatio
    /** Renders only the preview image without title, description, or metadata footer. Defaults to `false`. */
    imageOnly?: boolean
    /** Shows a hover tooltip with the full description text. Defaults to `true`. */
    showDescriptionTooltip?: boolean
    /** Opens external URLs in a new tab with `noopener noreferrer`. Defaults to `true` for HTTP(S) links. */
    external?: boolean
    /** Forces a skeleton loading state. */
    loading?: boolean
  }

function RichLinkSkeleton({ layout }: { layout: RichLinkLayout }) {
  return (
    <div
      className={cn(
        "flex w-full",
        layout === "horizontal" ? "flex-col sm:flex-row" : "flex-col"
      )}
    >
      <Skeleton
        animation="shimmer"
        borderRadius="none"
        className={cn(
          layout === "horizontal"
            ? "h-36 w-full sm:h-auto sm:w-44 sm:shrink-0"
            : "h-44 w-full"
        )}
      />
      <div className="flex flex-1 flex-col justify-center gap-2 p-4">
        <Skeleton animation="shimmer" className="h-4 w-3/4" />
        <Skeleton animation="shimmer" className="h-3 w-full" />
        <Skeleton animation="shimmer" className="h-3 w-1/2" />
      </div>
    </div>
  )
}

const IMAGE_POSITION_CLASSES: Record<RichLinkImagePosition, string> = {
  top: "object-top",
  center: "object-center",
  bottom: "object-bottom",
  left: "object-left",
  right: "object-right",
}

function RichLinkMedia({
  image,
  title,
  imagePosition,
  imageRatio,
  className,
}: {
  image?: string
  title: string
  imagePosition: RichLinkImagePosition
  imageRatio: RichLinkImageRatio
  className: string
}) {
  const isNaturalImage = imageRatio === "image"
  const customAspectStyle =
    imageRatio !== "auto" && imageRatio !== "image"
      ? { aspectRatio: imageRatio }
      : undefined

  return (
    <div
      data-slot="rich-link-image"
      style={customAspectStyle}
      className={cn(
        "relative overflow-hidden bg-(--accent)",
        className,
        imageRatio !== "auto" && "h-auto sm:h-auto"
      )}
    >
      {image !== undefined ? (
        <Image
          src={image}
          alt={title}
          width={1200}
          height={630}
          unoptimized
          loading="lazy"
          className={cn(
            isNaturalImage
              ? "block h-auto w-full object-contain"
              : "size-full object-cover",
            !isNaturalImage && IMAGE_POSITION_CLASSES[imagePosition]
          )}
        />
      ) : (
        <div className="flex size-full items-center justify-center p-4 text-xs text-(--foreground)/75">
          {title}
        </div>
      )}
    </div>
  )
}

function RichLinkFooterMeta({
  favicon,
  siteName,
  openExternal,
}: {
  favicon?: string
  siteName: string
  openExternal: boolean
}) {
  return (
    <div
      data-slot="rich-link-meta"
      className="flex items-center gap-1.5 text-xs text-(--foreground)/75"
    >
      {favicon !== undefined ? (
        <Image
          src={favicon}
          alt=""
          width={16}
          height={16}
          unoptimized
          className="size-3.5 shrink-0 rounded-xs object-contain"
        />
      ) : (
        <IconWorld className="size-3.5 shrink-0" aria-hidden="true" />
      )}
      <span className="truncate">{siteName}</span>
      {openExternal ? (
        <IconExternalLink
          className="ms-auto size-3.5 shrink-0 opacity-75 transition-opacity group-hover/rich-link:opacity-100"
          aria-hidden="true"
        />
      ) : null}
    </div>
  )
}

function RichLinkDescription({
  description,
  showTooltip,
}: {
  description?: string
  showTooltip: boolean
}) {
  if (description === undefined) {
    return null
  }
  const node = (
    <p
      data-slot="rich-link-description"
      className="text-xs leading-relaxed text-(--foreground)/80"
    >
      {description}
    </p>
  )
  if (!showTooltip) {
    return node
  }
  return (
    <Tooltip>
      <TooltipTrigger className="block w-full">{node}</TooltipTrigger>
      <TooltipContent
        variant="default"
        className="max-w-sm whitespace-normal text-start leading-relaxed"
      >
        {description}
      </TooltipContent>
    </Tooltip>
  )
}

function RichLinkBody({
  layout,
  isCompact,
  imageOnly,
  showDescriptionTooltip,
  image,
  imagePosition,
  imagePlacement,
  imageRatio,
  title,
  description,
  favicon,
  siteName,
  openExternal,
}: {
  layout: RichLinkLayout
  isCompact: boolean
  imageOnly: boolean
  showDescriptionTooltip: boolean
  image?: string
  imagePosition: RichLinkImagePosition
  imagePlacement: RichLinkImagePlacement
  imageRatio: RichLinkImageRatio
  title: string
  description?: string
  favicon?: string
  siteName: string
  openExternal: boolean
}) {
  if (imageOnly) {
    return (
      <RichLinkMedia
        image={image}
        title={title}
        imagePosition={imagePosition}
        imageRatio={imageRatio}
        className={imageRatio === "auto" ? "h-56 w-full" : "w-full"}
      />
    )
  }

  return (
    <>
      {image !== undefined && !isCompact ? (
        <RichLinkMedia
          image={image}
          title={title}
          imagePosition={imagePosition}
          imageRatio={imageRatio}
          className={cn(
            "shrink-0",
            layout === "horizontal"
              ? "h-44 w-full sm:h-auto sm:w-44"
              : "h-48 w-full",
            imagePlacement === "end" && "order-last"
          )}
        />
      ) : null}

      <div
        data-slot="rich-link-content"
        className="flex min-w-0 flex-1 flex-col justify-between gap-3 p-4"
      >
        <div className="space-y-1.5">
          <div
            data-slot="rich-link-title"
            className="font-heading text-sm font-semibold text-(--foreground) group-hover/rich-link:text-(--color-primary-vibrant)"
          >
            {title}
          </div>
          <RichLinkDescription
            description={description}
            showTooltip={showDescriptionTooltip}
          />
        </div>

        <RichLinkFooterMeta
          favicon={favicon}
          siteName={siteName}
          openExternal={openExternal}
        />
      </div>
    </>
  )
}

/**
 * Interactive link preview card displaying a target website's thumbnail image, title, description, and origin metadata.
 */
export function RichLink({
  href,
  title: propTitle,
  description: propDescription,
  image: propImage,
  siteName: propSiteName,
  favicon: propFavicon,
  metadataEndpoint,
  resolveMetadata,
  variant = "default",
  layout = "horizontal",
  borderRadius = "l",
  effect = "none",
  imagePosition = "top",
  imagePlacement = "start",
  imageRatio = "auto",
  imageOnly = false,
  showDescriptionTooltip = true,
  external,
  loading = false,
  className,
  children,
  ...props
}: RichLinkProps) {
  const hasInitialData =
    propTitle !== undefined ||
    propDescription !== undefined ||
    propImage !== undefined

  const { fetched, fetching } = useRichLinkMetadata(
    href,
    hasInitialData,
    metadataEndpoint,
    resolveMetadata
  )

  const title = propTitle ?? fetched?.title ?? extractHostname(href)
  const description = propDescription ?? fetched?.description
  const image = propImage ?? fetched?.image
  const siteName = propSiteName ?? fetched?.siteName ?? extractHostname(href)
  const favicon = propFavicon ?? fetched?.favicon

  const openExternal = external ?? isExternalHref(href)
  const isCompact = variant === "compact"
  const showSkeleton = loading || (fetching && !hasInitialData)

  return (
    <Link
      href={href}
      target={openExternal ? "_blank" : undefined}
      rel={openExternal ? "noopener noreferrer" : undefined}
      data-slot="rich-link"
      data-variant={variant}
      data-layout={layout}
      aria-label={imageOnly ? title : undefined}
      className={cn(
        richLinkVariants({ variant, layout, borderRadius, effect }),
        className
      )}
      {...props}
    >
      {children !== undefined ? (
        children
      ) : showSkeleton ? (
        <RichLinkSkeleton layout={layout} />
      ) : (
        <RichLinkBody
          layout={layout}
          isCompact={isCompact}
          imageOnly={imageOnly}
          showDescriptionTooltip={showDescriptionTooltip}
          image={image}
          imagePosition={imagePosition}
          imagePlacement={imagePlacement}
          imageRatio={imageRatio}
          title={title}
          description={description}
          favicon={favicon}
          siteName={siteName}
          openExternal={openExternal}
        />
      )}
    </Link>
  )
}
