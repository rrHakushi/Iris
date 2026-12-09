"use client"

import * as React from "react"
import {
  Button,
  ButtonGroup,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
  Separator,
} from "@NamelessLiberty/hephaestus"
import type {
  SelectBorderRadius,
  SelectEffect,
  SelectSize,
} from "@NamelessLiberty/hephaestus"

const SIZES: SelectSize[] = ["s", "m", "l"]
const RADII: SelectBorderRadius[] = ["none", "s", "m", "l", "xl"]
const EFFECTS: SelectEffect[] = ["none", "frost", "blur"]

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

function SelectPlayground() {
  const [size, setSize] = React.useState<SelectSize>("m")
  const [borderRadius, setBorderRadius] = React.useState<SelectBorderRadius>("m")
  const [effect, setEffect] = React.useState<SelectEffect>("none")
  const [invalid, setInvalid] = React.useState(false)
  const [disabled, setDisabled] = React.useState(false)
  const [value, setValue] = React.useState("tokyo")

  return (
    <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-heading text-base font-semibold text-start">Playground</h3>
        <span className="font-mono text-xs text-(--color-dim-pastel)">
          Selected: {value}
        </span>
      </div>

      <div className="flex min-h-28 items-center justify-center rounded-(--radius-md) border border-(--border) bg-gradient-to-br from-[color-mix(in_srgb,var(--color-primary-vibrant)_20%,var(--background))] via-(--background) to-[color-mix(in_srgb,var(--color-secondary-vibrant)_18%,var(--background))] p-6">
        <div className="w-full max-w-xs">
          <Select
            value={value}
            onValueChange={setValue}
            invalid={invalid}
            disabled={disabled}
          >
            <SelectTrigger size={size} borderRadius={borderRadius} effect={effect}>
              <SelectValue placeholder="Choose a region..." />
            </SelectTrigger>
            <SelectContent borderRadius={borderRadius} effect={effect}>
              <SelectGroup>
                <SelectLabel>Asia Pacific</SelectLabel>
                <SelectItem value="tokyo">Tokyo (ap-northeast-1)</SelectItem>
                <SelectItem value="singapore">Singapore (ap-southeast-1)</SelectItem>
              </SelectGroup>
              <SelectSeparator />
              <SelectGroup>
                <SelectLabel>Europe & Americas</SelectLabel>
                <SelectItem value="frankfurt">Frankfurt (eu-central-1)</SelectItem>
                <SelectItem value="virginia">N. Virginia (us-east-1)</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <OptionRow label="Size" options={SIZES} value={size} onChange={setSize} />
        <OptionRow
          label="Border Radius"
          options={RADII}
          value={borderRadius}
          onChange={setBorderRadius}
        />
        <OptionRow label="Effect" options={EFFECTS} value={effect} onChange={setEffect} />
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-(--color-dim-pastel)">States</p>
          <div className="flex flex-wrap gap-2">
            <Button
              size="xs"
              variant={invalid ? "destructive" : "outline"}
              onClick={() => setInvalid((prev) => !prev)}
            >
              Invalid
            </Button>
            <Button
              size="xs"
              variant={disabled ? "destructive" : "outline"}
              onClick={() => setDisabled((prev) => !prev)}
            >
              Disabled
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}

export default function SelectShowcasePage() {
  const [multiValues, setMultiValues] = React.useState<string[]>(["tokyo", "frankfurt"])

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="font-heading text-2xl font-bold text-start">Select</h2>
        <p className="text-sm text-(--color-dim-pastel)">
          Portal-positioned single and multi-select listbox with groups, labels, separators, and surface effects.
        </p>
      </header>

      <SelectPlayground />

      <Separator />

      <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-heading text-base font-semibold text-start">Multi-Select</h3>
          <span className="font-mono text-xs text-(--color-dim-pastel)">
            [{multiValues.join(", ")}]
          </span>
        </div>
        <div className="max-w-xs">
          <Select multiple value={multiValues} onValueChange={setMultiValues}>
            <SelectTrigger>
              <SelectValue placeholder="Choose regions..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="tokyo">Tokyo</SelectItem>
              <SelectItem value="singapore">Singapore</SelectItem>
              <SelectItem value="frankfurt">Frankfurt</SelectItem>
              <SelectItem value="virginia">N. Virginia</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </section>
    </div>
  )
}
