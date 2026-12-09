"use client"

import * as React from "react"
import {
  Button,
  ButtonGroup,
  Field,
  FieldDescription,
  FieldLabel,
  Separator,
  Textarea,
} from "@NamelessLiberty/hephaestus"
import type {
  TextareaBorderRadius,
  TextareaEffect,
  TextareaResize,
  TextareaSize,
  TextareaVariant,
} from "@NamelessLiberty/hephaestus"

const VARIANTS: TextareaVariant[] = ["default", "outline", "filled", "ghost"]
const SIZES: TextareaSize[] = ["s", "m", "l"]
const RADII: TextareaBorderRadius[] = ["none", "s", "m", "l", "xl"]
const EFFECTS: TextareaEffect[] = ["none", "frost", "blur"]
const RESIZES: TextareaResize[] = ["none", "vertical", "horizontal", "both"]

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

function TextareaPlayground() {
  const [variant, setVariant] = React.useState<TextareaVariant>("default")
  const [size, setSize] = React.useState<TextareaSize>("m")
  const [borderRadius, setBorderRadius] =
    React.useState<TextareaBorderRadius>("m")
  const [effect, setEffect] = React.useState<TextareaEffect>("none")
  const [resize, setResize] = React.useState<TextareaResize>("vertical")
  const [autoResize, setAutoResize] = React.useState(false)
  const [invalid, setInvalid] = React.useState(false)
  const [disabled, setDisabled] = React.useState(false)

  return (
    <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
      <h3 className="font-heading text-base font-semibold text-start">
        Playground
      </h3>

      <div className="rounded-(--radius-md) border border-(--border) bg-gradient-to-br from-[color-mix(in_srgb,var(--color-primary-vibrant)_16%,var(--background))] via-(--background) to-[color-mix(in_srgb,var(--color-secondary-vibrant)_14%,var(--background))] p-5">
        <Textarea
          variant={variant}
          size={size}
          borderRadius={borderRadius}
          effect={effect}
          resize={resize}
          autoResize={autoResize}
          invalid={invalid}
          disabled={disabled}
          placeholder="Write your message here..."
        />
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
        <OptionRow
          label="Effect"
          options={EFFECTS}
          value={effect}
          onChange={setEffect}
        />
        <OptionRow
          label="Resize"
          options={RESIZES}
          value={resize}
          onChange={setResize}
        />
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-(--color-dim-pastel)">
            States
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              size="xs"
              variant={autoResize ? "primary" : "outline"}
              onClick={() => setAutoResize((p) => !p)}
            >
              Auto-resize: {autoResize ? "On" : "Off"}
            </Button>
            <Button
              size="xs"
              variant={invalid ? "destructive" : "outline"}
              onClick={() => setInvalid((p) => !p)}
            >
              Invalid
            </Button>
            <Button
              size="xs"
              variant={disabled ? "secondary" : "outline"}
              onClick={() => setDisabled((p) => !p)}
            >
              Disabled
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}

export default function TextareaPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <header className="space-y-1 text-start">
        <h2 className="font-heading text-2xl font-bold tracking-tight">
          Textarea
        </h2>
        <p className="text-sm text-(--color-dim-pastel)">
          Multi-line text input with keyboard-only outer focus rings, surface
          variants, glass effects, and optional CSS auto-resizing.
        </p>
      </header>

      <TextareaPlayground />

      <Separator />

      <section className="rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
        <Field className="max-w-lg">
          <FieldLabel htmlFor="bio-textarea">Release Notes</FieldLabel>
          <Textarea
            id="bio-textarea"
            autoResize
            placeholder="Type multiple lines to watch autoResize grow..."
          />
          <FieldDescription>
            Uses <code>autoResize</code> (<code>field-sizing-content</code>) to
            expand automatically as you type.
          </FieldDescription>
        </Field>
      </section>
    </div>
  )
}
