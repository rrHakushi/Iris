"use client"

import * as React from "react"
import { Button, ButtonGroup, Separator, Toggle } from "@NamelessLiberty/hephaestus"
import type {
  ToggleBorderRadius,
  ToggleEffect,
  ToggleSize,
  ToggleVariant,
} from "@NamelessLiberty/hephaestus"
import {
  IconBold,
  IconBookmark,
  IconItalic,
  IconUnderline,
} from "@NamelessLiberty/hephaestus/icons"

const VARIANTS: ToggleVariant[] = [
  "default",
  "outline",
  "primary",
  "secondary",
  "dim",
  "ghost",
]
const SIZES: ToggleSize[] = ["xs", "s", "m", "l", "xl"]
const RADII: ToggleBorderRadius[] = ["none", "s", "m", "l", "xl"]
const EFFECTS: ToggleEffect[] = ["none", "frost", "blur"]

function TogglePlayground() {
  const [variant, setVariant] = React.useState<ToggleVariant>("outline")
  const [size, setSize] = React.useState<ToggleSize>("m")
  const [borderRadius, setBorderRadius] = React.useState<ToggleBorderRadius>("m")
  const [effect, setEffect] = React.useState<ToggleEffect>("none")
  const [pressed, setPressed] = React.useState(true)

  return (
    <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-heading text-base font-semibold text-start">Playground</h3>
        <span className="font-mono text-xs text-(--color-dim-pastel)">
          Pressed: {String(pressed)}
        </span>
      </div>

      <div className="flex min-h-28 items-center justify-center rounded-(--radius-md) border border-(--border) bg-gradient-to-br from-[color-mix(in_srgb,var(--color-primary-vibrant)_20%,var(--background))] via-(--background) to-[color-mix(in_srgb,var(--color-secondary-vibrant)_18%,var(--background))] p-6">
        <Toggle
          variant={variant}
          size={size}
          borderRadius={borderRadius}
          effect={effect}
          pressed={pressed}
          onPressedChange={setPressed}
        >
          <IconBookmark />
          Bookmark
        </Toggle>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-(--color-dim-pastel)">Variant</p>
          <ButtonGroup size="xs" attached>
            {VARIANTS.map((v) => (
              <Button
                key={v}
                variant={variant === v ? "primary" : "outline"}
                onClick={() => setVariant(v)}
              >
                {v}
              </Button>
            ))}
          </ButtonGroup>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-medium text-(--color-dim-pastel)">Size</p>
          <ButtonGroup size="xs" attached>
            {SIZES.map((s) => (
              <Button
                key={s}
                variant={size === s ? "primary" : "outline"}
                onClick={() => setSize(s)}
              >
                {s}
              </Button>
            ))}
          </ButtonGroup>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-medium text-(--color-dim-pastel)">Border Radius</p>
          <ButtonGroup size="xs" attached>
            {RADII.map((r) => (
              <Button
                key={r}
                variant={borderRadius === r ? "primary" : "outline"}
                onClick={() => setBorderRadius(r)}
              >
                {r}
              </Button>
            ))}
          </ButtonGroup>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-medium text-(--color-dim-pastel)">Effect</p>
          <ButtonGroup size="xs" attached>
            {EFFECTS.map((ef) => (
              <Button
                key={ef}
                variant={effect === ef ? "primary" : "outline"}
                onClick={() => setEffect(ef)}
              >
                {ef}
              </Button>
            ))}
          </ButtonGroup>
        </div>
      </div>
    </section>
  )
}

export default function ToggleShowcasePage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="font-heading text-2xl font-bold text-start">Toggle</h2>
        <p className="text-sm text-(--color-dim-pastel)">
          Two-state pressable button supporting controlled and uncontrolled pressed states.
        </p>
      </header>

      <TogglePlayground />

      <Separator />

      <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
        <h3 className="font-heading text-base font-semibold text-start">
          Icon-Only Formatting Bar
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          <Toggle iconOnly aria-label="Toggle bold" variant="outline" defaultPressed>
            <IconBold />
          </Toggle>
          <Toggle iconOnly aria-label="Toggle italic" variant="outline">
            <IconItalic />
          </Toggle>
          <Toggle iconOnly aria-label="Toggle underline" variant="outline">
            <IconUnderline />
          </Toggle>
          <Toggle iconOnly aria-label="Disabled toggle" variant="outline" disabled>
            <IconBookmark />
          </Toggle>
        </div>
      </section>
    </div>
  )
}
