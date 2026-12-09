"use client"

import * as React from "react"
import {
  Button,
  ButtonGroup,
  Separator,
  Text,
} from "@NamelessLiberty/hephaestus"
import type {
  TextAlign,
  TextSize,
  TextVariant,
  TextWeight,
} from "@NamelessLiberty/hephaestus"

const VARIANTS: TextVariant[] = [
  "default",
  "muted",
  "dim",
  "primary",
  "secondary",
  "positive",
  "warning",
  "destructive",
  "info",
]
const SIZES: TextSize[] = ["xs", "s", "m", "l", "xl"]
const WEIGHTS: TextWeight[] = ["normal", "medium", "semibold", "bold"]
const ALIGNS: TextAlign[] = ["start", "center", "end"]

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
      <Text size="xs" variant="muted" weight="medium">
        {label}
      </Text>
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

function TextPlayground() {
  const [variant, setVariant] = React.useState<TextVariant>("default")
  const [size, setSize] = React.useState<TextSize>("m")
  const [weight, setWeight] = React.useState<TextWeight>("normal")
  const [align, setAlign] = React.useState<TextAlign>("start")

  return (
    <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
      <Text as="div" size="m" weight="semibold">
        Playground
      </Text>

      <div className="rounded-(--radius-md) border border-(--border) bg-(--background) p-5">
        <Text variant={variant} size={size} weight={weight} align={align}>
          Hephaestus Text adapts cleanly across dark, light, and AMOLED themes.
        </Text>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <OptionRow label="Variant" options={VARIANTS} value={variant} onChange={setVariant} />
        <OptionRow label="Size" options={SIZES} value={size} onChange={setSize} />
        <OptionRow label="Weight" options={WEIGHTS} value={weight} onChange={setWeight} />
        <OptionRow label="Align" options={ALIGNS} value={align} onChange={setAlign} />
      </div>
    </section>
  )
}

export default function TextPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <header className="space-y-1 text-start">
        <h2 className="font-heading text-2xl font-bold tracking-tight">Text</h2>
        <Text variant="muted" size="s">
          Theme-aware typography component for paragraphs, inline labels, code,
          and blockquotes.
        </Text>
      </header>

      <TextPlayground />

      <Separator />

      <section className="space-y-3 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
        <Text as="div" size="m" weight="semibold">
          Semantic Elements
        </Text>
        <div className="space-y-2">
          <Text as="p">Paragraph using default foreground contrast.</Text>
          <Text as="blockquote">Blockquote with logical start border.</Text>
          <Text as="code">@NamelessLiberty/hephaestus</Text>
        </div>
      </section>
    </div>
  )
}
