"use client"

import * as React from "react"
import {
  Button,
  ButtonGroup,
  RichLink,
  Separator,
} from "@NamelessLiberty/hephaestus"
import type {
  RichLinkBorderRadius,
  RichLinkEffect,
  RichLinkImagePlacement,
  RichLinkImagePosition,
  RichLinkImageRatio,
  RichLinkLayout,
  RichLinkVariant,
} from "@NamelessLiberty/hephaestus"

const VARIANTS: RichLinkVariant[] = ["default", "outline", "filled", "compact"]
const LAYOUTS: RichLinkLayout[] = ["horizontal", "vertical"]
const RADII: RichLinkBorderRadius[] = ["none", "s", "m", "l", "xl"]
const EFFECTS: RichLinkEffect[] = ["none", "frost", "blur"]
const IMAGE_POSITIONS: RichLinkImagePosition[] = [
  "top",
  "center",
  "bottom",
  "left",
  "right",
]
const IMAGE_PLACEMENTS: RichLinkImagePlacement[] = ["start", "end"]
const IMAGE_RATIOS: RichLinkImageRatio[] = [
  "auto",
  "image",
  "16/9",
  "4/3",
  "1/1",
  "3/4",
  "2/3",
]

const DEMO_URLS = [
  "https://namelessliberty.com/borealis/manga/29",
  "https://namelessliberty.com/borealis/manga/22",
]

function OptionRow<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: T[]
  value: T
  onChange: (next: T) => void
}) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium text-(--color-dim-pastel)">{label}</p>
      <ButtonGroup size="xs" attached className="flex-wrap">
        {options.map((opt) => (
          <Button
            key={opt}
            variant={value === opt ? "primary" : "outline"}
            onClick={() => onChange(opt)}
          >
            {opt}
          </Button>
        ))}
      </ButtonGroup>
    </div>
  )
}

function RichLinkPlayground() {
  const [variant, setVariant] = React.useState<RichLinkVariant>("default")
  const [layout, setLayout] = React.useState<RichLinkLayout>("horizontal")
  const [borderRadius, setBorderRadius] =
    React.useState<RichLinkBorderRadius>("l")
  const [effect, setEffect] = React.useState<RichLinkEffect>("none")
  const [imagePosition, setImagePosition] =
    React.useState<RichLinkImagePosition>("top")
  const [imagePlacement, setImagePlacement] =
    React.useState<RichLinkImagePlacement>("start")
  const [imageRatio, setImageRatio] = React.useState<RichLinkImageRatio>("auto")
  const [imageOnly, setImageOnly] = React.useState(false)
  const [loading, setLoading] = React.useState(false)

  return (
    <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
      <h3 className="font-heading text-base font-semibold text-start">
        Live Unfurl Playground
      </h3>

      <div className="grid gap-4 rounded-(--radius-md) border border-(--border) bg-gradient-to-br from-[color-mix(in_srgb,var(--color-primary-vibrant)_18%,var(--background))] via-(--background) to-[color-mix(in_srgb,var(--color-secondary-vibrant)_15%,var(--background))] p-5 md:grid-cols-2">
        {DEMO_URLS.map((url) => (
          <RichLink
            key={url}
            href={url}
            metadataEndpoint="/api/hephaestus/unfurl"
            variant={variant}
            layout={layout}
            borderRadius={borderRadius}
            effect={effect}
            imagePosition={imagePosition}
            imagePlacement={imagePlacement}
            imageRatio={imageRatio}
            imageOnly={imageOnly}
            loading={loading}
          />
        ))}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <OptionRow label="Variant" options={VARIANTS} value={variant} onChange={setVariant} />
        <OptionRow label="Layout" options={LAYOUTS} value={layout} onChange={setLayout} />
        <OptionRow label="Border Radius" options={RADII} value={borderRadius} onChange={setBorderRadius} />
        <OptionRow label="Effect" options={EFFECTS} value={effect} onChange={setEffect} />
        <OptionRow label="Image Position" options={IMAGE_POSITIONS} value={imagePosition} onChange={setImagePosition} />
        <OptionRow label="Image Placement" options={IMAGE_PLACEMENTS} value={imagePlacement} onChange={setImagePlacement} />
        <OptionRow label="Image Ratio" options={IMAGE_RATIOS} value={imageRatio} onChange={setImageRatio} />
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-(--color-dim-pastel)">
            States
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              size="xs"
              variant={imageOnly ? "primary" : "outline"}
              onClick={() => setImageOnly((prev) => !prev)}
            >
              Image Only: {imageOnly ? "On" : "Off"}
            </Button>
            <Button
              size="xs"
              variant={loading ? "primary" : "outline"}
              onClick={() => setLoading((prev) => !prev)}
            >
              Loading Skeleton: {loading ? "On" : "Off"}
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}

export default function RichLinkPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <header className="space-y-1 text-start">
        <h2 className="font-heading text-2xl font-bold tracking-tight">
          Rich Link
        </h2>
        <p className="text-sm text-(--color-dim-pastel)">
          Interactive link preview card displaying target website OpenGraph
          image, title, description, and hostname, navigating on click.
        </p>
      </header>

      <RichLinkPlayground />

      <Separator />

      <section className="space-y-3 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
        <h3 className="font-heading text-base font-semibold text-start">
          Static Metadata Props
        </h3>
        <RichLink
          href="https://namelessliberty.com/borealis/manga/29"
          title="Borealis Manga #29"
          description="Read and track chapters, metadata, and community lists directly inside Borealis."
          siteName="namelessliberty.com"
          variant="outline"
          className="max-w-xl"
        />
      </section>
    </div>
  )
}
