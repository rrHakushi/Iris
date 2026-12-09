"use client"

import * as React from "react"
import {
  Badge,
  Button,
  ButtonGroup,
  Separator,
} from "@NamelessLiberty/hephaestus"
import type {
  BadgeBorderRadius,
  BadgeEffect,
  BadgeSize,
  BadgeVariant,
} from "@NamelessLiberty/hephaestus"
import { IconCheck, IconSparkles } from "@NamelessLiberty/hephaestus/icons"

const VARIANTS: BadgeVariant[] = [
  "primary",
  "secondary",
  "outline",
  "dim",
  "ghost",
  "destructive",
  "positive",
  "warning",
  "info",
]
const SIZES: BadgeSize[] = ["xs", "s", "m", "l"]
const RADII: BadgeBorderRadius[] = ["none", "s", "m", "l", "xl", "full"]
const EFFECTS: BadgeEffect[] = ["none", "frost", "blur"]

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

function BadgePlayground() {
  const [variant, setVariant] = React.useState<BadgeVariant>("primary")
  const [size, setSize] = React.useState<BadgeSize>("s")
  const [borderRadius, setBorderRadius] = React.useState<BadgeBorderRadius>("full")
  const [effect, setEffect] = React.useState<BadgeEffect>("none")

  return (
    <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
      <h3 className="font-heading text-base font-semibold text-start">Playground</h3>

      <div className="flex min-h-28 items-center justify-center rounded-(--radius-md) border border-(--border) bg-gradient-to-br from-[color-mix(in_srgb,var(--color-primary-vibrant)_20%,var(--background))] via-(--background) to-[color-mix(in_srgb,var(--color-secondary-vibrant)_18%,var(--background))] p-6">
        <Badge
          variant={variant}
          size={size}
          borderRadius={borderRadius}
          effect={effect}
          startIcon={<IconSparkles />}
        >
          Hephaestus UI
        </Badge>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <OptionRow
          label="Variant"
          options={VARIANTS}
          value={variant}
          onChange={setVariant}
        />
        <OptionRow label="Size" options={SIZES} value={size} onChange={setSize} />
        <OptionRow
          label="Border Radius"
          options={RADII}
          value={borderRadius}
          onChange={setBorderRadius}
        />
        <OptionRow label="Effect" options={EFFECTS} value={effect} onChange={setEffect} />
      </div>
    </section>
  )
}

export default function BadgeShowcasePage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="font-heading text-2xl font-bold text-start">Badge</h2>
        <p className="text-sm text-(--color-dim-pastel)">
          Status pills and labels with semantic variants, sizes, border radii, and surface effects.
        </p>
      </header>

      <BadgePlayground />

      <Separator />

      <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
        <h3 className="font-heading text-base font-semibold text-start">All Variants</h3>
        <div className="flex flex-wrap items-center gap-2">
          {VARIANTS.map((v) => (
            <Badge
              key={v}
              variant={v}
              startIcon={v === "positive" ? <IconCheck /> : undefined}
            >
              {v}
            </Badge>
          ))}
        </div>
      </section>
    </div>
  )
}
