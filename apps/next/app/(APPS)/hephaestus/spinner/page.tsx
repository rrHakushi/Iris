"use client"

import * as React from "react"
import { Button, ButtonGroup, Separator, Spinner } from "@NamelessLiberty/hephaestus"
import type { SpinnerSize, SpinnerVariant } from "@NamelessLiberty/hephaestus"

const SIZES: SpinnerSize[] = ["xs", "s", "m", "l", "xl"]
const VARIANTS: SpinnerVariant[] = ["current", "primary", "secondary", "dim"]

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
      <p className="text-xs font-medium text-(--color-grey-vibrant)">{label}</p>
      <ButtonGroup size="xs" attached>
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

function SpinnerPlayground() {
  const [size, setSize] = React.useState<SpinnerSize>("l")
  const [variant, setVariant] = React.useState<SpinnerVariant>("primary")

  return (
    <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
      <h3 className="font-heading text-base font-semibold text-start">Playground</h3>

      <div className="flex min-h-28 items-center justify-center rounded-(--radius-md) border border-(--border) bg-(--background) p-6">
        <Spinner size={size} variant={variant} />
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <OptionRow label="Size" options={SIZES} value={size} onChange={setSize} />
        <OptionRow
          label="Variant"
          options={VARIANTS}
          value={variant}
          onChange={setVariant}
        />
      </div>
    </section>
  )
}

export default function SpinnerShowcasePage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="font-heading text-2xl font-bold text-start">Spinner</h2>
        <p className="text-sm text-(--color-grey-vibrant)">
          Accessible spinning loader indicator with size scale and semantic color tokens.
        </p>
      </header>

      <SpinnerPlayground />

      <Separator />

      <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
        <h3 className="font-heading text-base font-semibold text-start">All Sizes</h3>
        <div className="flex flex-wrap items-center gap-6">
          {SIZES.map((s) => (
            <div key={s} className="flex flex-col items-center gap-2">
              <Spinner size={s} variant="primary" />
              <span className="font-mono text-xs text-(--color-grey-vibrant)">{s}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
