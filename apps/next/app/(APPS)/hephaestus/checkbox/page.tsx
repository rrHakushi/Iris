"use client"

import * as React from "react"
import {
  Button,
  ButtonGroup,
  Checkbox,
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldTitle,
  Separator,
} from "@NamelessLiberty/hephaestus"
import type {
  CheckboxBorderRadius,
  CheckboxSize,
  CheckboxVariant,
} from "@NamelessLiberty/hephaestus"

const VARIANTS: CheckboxVariant[] = ["primary", "secondary", "dim"]
const SIZES: CheckboxSize[] = ["s", "m", "l"]
const RADII: CheckboxBorderRadius[] = ["none", "s", "m", "full"]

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

function CheckboxPlayground() {
  const [variant, setVariant] = React.useState<CheckboxVariant>("primary")
  const [size, setSize] = React.useState<CheckboxSize>("m")
  const [borderRadius, setBorderRadius] =
    React.useState<CheckboxBorderRadius>("s")
  const [checked, setChecked] = React.useState(true)
  const [indeterminate, setIndeterminate] = React.useState(false)
  const [invalid, setInvalid] = React.useState(false)
  const [disabled, setDisabled] = React.useState(false)

  return (
    <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
      <h3 className="font-heading text-base font-semibold text-start">
        Playground
      </h3>

      <div className="flex min-h-24 items-center justify-center rounded-(--radius-md) border border-(--border) bg-(--background) p-6">
        <FieldLabel className="gap-2.5">
          <Checkbox
            variant={variant}
            size={size}
            borderRadius={borderRadius}
            checked={checked}
            indeterminate={indeterminate}
            invalid={invalid}
            disabled={disabled}
            onCheckedChange={(next) => {
              setIndeterminate(false)
              setChecked(next)
            }}
          />
          <span>
            Accept terms (
            {indeterminate ? "indeterminate" : checked ? "checked" : "unchecked"}
            )
          </span>
        </FieldLabel>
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
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-(--color-dim-pastel)">
            States
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              size="xs"
              variant={indeterminate ? "primary" : "outline"}
              onClick={() => setIndeterminate((p) => !p)}
            >
              Indeterminate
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

export default function CheckboxPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <header className="space-y-1 text-start">
        <h2 className="font-heading text-2xl font-bold tracking-tight">
          Checkbox
        </h2>
        <p className="text-sm text-(--color-dim-pastel)">
          Accessible checkbox control supporting checked, unchecked, and
          indeterminate states.
        </p>
      </header>

      <CheckboxPlayground />

      <Separator />

      <section className="space-y-3 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
        <h3 className="font-heading text-base font-semibold text-start">
          With Field Composition
        </h3>
        <Field orientation="horizontal">
          <Checkbox id="notify-updates" defaultChecked />
          <FieldContent>
            <FieldLabel htmlFor="notify-updates">
              <FieldTitle>Release notifications</FieldTitle>
            </FieldLabel>
            <FieldDescription>
              Receive an alert whenever a new Hephaestus component ships.
            </FieldDescription>
          </FieldContent>
        </Field>
      </section>
    </div>
  )
}
