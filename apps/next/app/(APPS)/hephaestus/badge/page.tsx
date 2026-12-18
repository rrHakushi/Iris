"use client"

import * as React from "react"
import { Badge, Button, ButtonGroup, Separator } from "@NamelessLiberty/hephaestus"
import type { BadgeEffect, BadgeSize, BadgeVariant } from "@NamelessLiberty/hephaestus"
import { IconCheck, IconSparkles } from "@NamelessLiberty/hephaestus/icons"

const VARIANTS: BadgeVariant[] = ["primary", "secondary", "outline", "dim", "ghost", "destructive", "positive", "warning", "info"]
const SIZES: BadgeSize[] = ["xs", "s", "m", "l"]
const EFFECTS: BadgeEffect[] = ["none", "frost", "blur"]

function OptionRow<T extends string>({ label, options, value, onChange }: { label: string; options: T[]; value: T; onChange: (next: T) => void }) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium text-(--color-grey-vibrant)">{label}</p>
      <ButtonGroup size="xs" attached className="flex-wrap">
        {options.map((opt) => (
          <Button key={opt} variant={value === opt ? "primary" : "outline"} onClick={() => onChange(opt)}>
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
  const [effect, setEffect] = React.useState<BadgeEffect>("none")

  return (
    <section className="space-y-4 p-5 rounded-(--radius-lg) border border-(--border) bg-(--surface)">
      <h3 className="text-base font-semibold text-start font-heading">Playground</h3>

      <div className="min-h-28 p-6 flex items-center justify-center rounded-(--radius-md) border border-(--border) bg-gradient-to-br from-[color-mix(in_srgb,var(--color-primary-vibrant)_20%,var(--background))] via-(--background) to-[color-mix(in_srgb,var(--color-secondary-vibrant)_18%,var(--background))]">
        <Badge variant={variant} size={size} effect={effect} startIcon={<IconSparkles />}>
          Hephaestus UI
        </Badge>
      </div>

      <div className="gap-3 md:grid-cols-2 grid">
        <OptionRow label="Variant" options={VARIANTS} value={variant} onChange={setVariant} />
        <OptionRow label="Size" options={SIZES} value={size} onChange={setSize} />
        <OptionRow label="Effect" options={EFFECTS} value={effect} onChange={setEffect} />
      </div>
    </section>
  )
}

export default function BadgeShowcasePage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="text-2xl font-bold text-start font-heading">Badge</h2>
        <p className="text-sm text-(--color-grey-vibrant)">Status pills and labels with semantic variants, sizes, border radii, and surface effects.</p>
      </header>

      <BadgePlayground />

      <Separator />

      <section className="space-y-4 p-5 rounded-(--radius-lg) border border-(--border) bg-(--surface)">
        <h3 className="text-base font-semibold text-start font-heading">All Variants</h3>
        <div className="gap-2 flex flex-wrap items-center">
          {VARIANTS.map((v) => (
            <Badge key={v} variant={v} startIcon={v === "positive" ? <IconCheck /> : undefined}>
              {v}
            </Badge>
          ))}
        </div>
      </section>
    </div>
  )
}
