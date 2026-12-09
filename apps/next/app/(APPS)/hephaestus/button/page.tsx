"use client"

import * as React from "react"
import { Button, ButtonGroup, Separator } from "@NamelessLiberty/hephaestus"
import type {
  ButtonBorderRadius,
  ButtonEffect,
  ButtonSize,
  ButtonVariant,
} from "@NamelessLiberty/hephaestus"
import {
  IconArrowRight,
  IconBolt,
  IconCheck,
  IconExternalLink,
  IconPlus,
  IconSparkles,
  IconTrash,
} from "@NamelessLiberty/hephaestus/icons"

const VARIANTS: ButtonVariant[] = [
  "primary",
  "secondary",
  "outline",
  "dim",
  "ghost",
  "link",
  "icon",
  "destructive",
]

const SIZES: ButtonSize[] = ["xs", "s", "m", "l", "xl"]
const RADII: ButtonBorderRadius[] = ["none", "s", "m", "l", "xl"]
const EFFECTS: ButtonEffect[] = ["none", "frost", "blur", "shimmer"]

function ButtonPlayground() {
  const [variant, setVariant] = React.useState<ButtonVariant>("primary")
  const [size, setSize] = React.useState<ButtonSize>("m")
  const [borderRadius, setBorderRadius] = React.useState<ButtonBorderRadius>("m")
  const [effect, setEffect] = React.useState<ButtonEffect>("none")
  const [loading, setLoading] = React.useState(false)
  const [disabled, setDisabled] = React.useState(false)
  const [active, setActive] = React.useState(false)
  const [iconOnly, setIconOnly] = React.useState(false)
  const [fullWidth, setFullWidth] = React.useState(false)

  return (
    <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
      <h3 className="font-heading text-base font-semibold text-start">Playground</h3>

      <div className="relative flex min-h-36 items-center justify-center overflow-hidden rounded-(--radius-md) border border-(--border) bg-gradient-to-br from-[color-mix(in_srgb,var(--color-primary-vibrant)_24%,var(--background))] via-(--background) to-[color-mix(in_srgb,var(--color-secondary-vibrant)_20%,var(--background))] p-6">
        <Button
          variant={variant}
          size={size}
          borderRadius={borderRadius}
          effect={effect}
          loading={loading}
          disabled={disabled}
          active={active}
          iconOnly={iconOnly}
          fullWidth={fullWidth}
          startIcon={<IconSparkles />}
          endIcon={iconOnly || variant === "icon" ? undefined : <IconArrowRight />}
          aria-label={iconOnly || variant === "icon" ? "Sparkles action" : undefined}
        >
          {iconOnly || variant === "icon" ? <IconSparkles /> : "Hephaestus Button"}
        </Button>
      </div>

      <div className="grid gap-4 text-start md:grid-cols-2">
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-(--color-dim-pastel)">Variant</span>
          <div className="flex flex-wrap gap-1.5">
            {VARIANTS.map((v) => (
              <Button key={v} size="xs" variant={variant === v ? "primary" : "outline"} onClick={() => setVariant(v)}>
                {v}
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="text-xs font-medium text-(--color-dim-pastel)">Size</span>
          <div>
            <ButtonGroup size="xs" variant="outline">
              {SIZES.map((s) => (
                <Button key={s} active={size === s} onClick={() => setSize(s)}>
                  {s}
                </Button>
              ))}
            </ButtonGroup>
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="text-xs font-medium text-(--color-dim-pastel)">Border Radius</span>
          <div>
            <ButtonGroup size="xs" variant="outline">
              {RADII.map((r) => (
                <Button key={r} active={borderRadius === r} onClick={() => setBorderRadius(r)}>
                  {r}
                </Button>
              ))}
            </ButtonGroup>
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="text-xs font-medium text-(--color-dim-pastel)">Effect</span>
          <div>
            <ButtonGroup size="xs" variant="outline">
              {EFFECTS.map((ef) => (
                <Button key={ef} active={effect === ef} onClick={() => setEffect(ef)}>
                  {ef}
                </Button>
              ))}
            </ButtonGroup>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 pt-1">
        <Button size="xs" variant={loading ? "primary" : "outline"} onClick={() => setLoading((v) => !v)}>
          loading: {String(loading)}
        </Button>
        <Button size="xs" variant={disabled ? "primary" : "outline"} onClick={() => setDisabled((v) => !v)}>
          disabled: {String(disabled)}
        </Button>
        <Button size="xs" variant={active ? "primary" : "outline"} onClick={() => setActive((v) => !v)}>
          active: {String(active)}
        </Button>
        <Button size="xs" variant={iconOnly ? "primary" : "outline"} onClick={() => setIconOnly((v) => !v)}>
          iconOnly: {String(iconOnly)}
        </Button>
        <Button size="xs" variant={fullWidth ? "primary" : "outline"} onClick={() => setFullWidth((v) => !v)}>
          fullWidth: {String(fullWidth)}
        </Button>
      </div>
    </section>
  )
}

export default function ButtonShowcasePage() {
  return (
    <div className="space-y-8">
      <header className="space-y-1 text-start">
        <h2 className="font-heading text-2xl font-semibold">Button</h2>
        <p className="text-sm text-(--color-dim-pastel)">
          Interactive action trigger supporting 8 variants, 5 sizes, 5 border-radius tokens,
          surface/animation effects, loading states, icon slots, and anchor links.
        </p>
      </header>

      <ButtonPlayground />

      <Separator />

      {/* Variants */}
      <section className="space-y-3 text-start">
        <h3 className="font-heading text-lg font-semibold">Variants</h3>
        <div className="flex flex-wrap items-center gap-3 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
          {VARIANTS.map((v) => (
            <Button
              key={v}
              variant={v}
              aria-label={v === "icon" ? "Icon button" : undefined}
              startIcon={v === "destructive" ? <IconTrash /> : undefined}
            >
              {v === "icon" ? <IconBolt /> : v}
            </Button>
          ))}
        </div>
      </section>

      {/* Sizes */}
      <section className="space-y-3 text-start">
        <h3 className="font-heading text-lg font-semibold">Sizes &amp; Icon-Only</h3>
        <div className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
          <div className="flex flex-wrap items-center gap-3">
            {SIZES.map((s) => (
              <Button key={s} size={s} startIcon={<IconPlus />}>
                Size {s}
              </Button>
            ))}
          </div>
          <Separator lineStyle="dashed" />
          <div className="flex flex-wrap items-center gap-3">
            {SIZES.map((s) => (
              <Button key={s} size={s} variant="outline" iconOnly aria-label={`Icon ${s}`}>
                <IconPlus />
              </Button>
            ))}
          </div>
        </div>
      </section>

      {/* Border Radius */}
      <section className="space-y-3 text-start">
        <h3 className="font-heading text-lg font-semibold">Border Radius</h3>
        <div className="flex flex-wrap items-center gap-3 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
          {RADII.map((r) => (
            <Button key={r} size="xl" borderRadius={r} variant="outline">
              radius: {r}
            </Button>
          ))}
        </div>
      </section>

      {/* Effects */}
      <section className="space-y-3 text-start">
        <h3 className="font-heading text-lg font-semibold">Effects</h3>
        <div className="grid gap-4 rounded-(--radius-lg) border border-(--border) bg-gradient-to-r from-[color-mix(in_srgb,var(--color-primary-vibrant)_30%,var(--surface))] via-(--surface) to-[color-mix(in_srgb,var(--color-secondary-vibrant)_25%,var(--surface))] p-6 sm:grid-cols-2 lg:grid-cols-4">
          {EFFECTS.map((ef) => (
            <div key={ef} className="flex flex-col items-start gap-2">
              <span className="font-mono text-xs text-(--color-dim-pastel)">effect=&quot;{ef}&quot;</span>
              <Button
                effect={ef}
                variant={ef === "frost" || ef === "blur" ? "outline" : "primary"}
                startIcon={<IconSparkles />}
              >
                {ef}
              </Button>
            </div>
          ))}
        </div>
      </section>

      {/* States & Links */}
      <section className="space-y-3 text-start">
        <h3 className="font-heading text-lg font-semibold">States, Icon Slots &amp; Links</h3>
        <div className="flex flex-wrap items-center gap-3 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
          <Button startIcon={<IconCheck />} endIcon={<IconArrowRight />}>
            Start &amp; End Icons
          </Button>
          <Button loading loadingText="Saving...">
            Save
          </Button>
          <Button active variant="outline">
            Active Toggle
          </Button>
          <Button disabled>Disabled</Button>
          <Button href="#links" variant="outline" endIcon={<IconExternalLink />}>
            Anchor Button
          </Button>
        </div>
      </section>
    </div>
  )
}
