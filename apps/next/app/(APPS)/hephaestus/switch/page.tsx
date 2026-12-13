"use client"

import * as React from "react"
import { Button, ButtonGroup, Separator, Switch } from "@NamelessLiberty/hephaestus"
import type { SwitchSize, SwitchVariant } from "@NamelessLiberty/hephaestus"

const VARIANTS: SwitchVariant[] = ["primary", "secondary", "dim"]
const SIZES: SwitchSize[] = ["s", "m", "l"]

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

function SwitchPlayground() {
  const [variant, setVariant] = React.useState<SwitchVariant>("primary")
  const [size, setSize] = React.useState<SwitchSize>("m")
  const [checked, setChecked] = React.useState(true)
  const [disabled, setDisabled] = React.useState(false)

  return (
    <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-heading text-base font-semibold text-start">Playground</h3>
        <span className="font-mono text-xs text-(--color-grey-vibrant)">
          Checked: {String(checked)}
        </span>
      </div>

      <div className="flex min-h-28 items-center justify-center rounded-(--radius-md) border border-(--border) bg-(--background) p-6">
        <Switch
          aria-label="Interactive switch"
          variant={variant}
          size={size}
          checked={checked}
          disabled={disabled}
          onCheckedChange={setChecked}
        />
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <OptionRow
          label="Variant"
          options={VARIANTS}
          value={variant}
          onChange={setVariant}
        />
        <OptionRow label="Size" options={SIZES} value={size} onChange={setSize} />
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-(--color-grey-vibrant)">State</p>
          <Button
            size="xs"
            variant={disabled ? "destructive" : "outline"}
            onClick={() => setDisabled((prev) => !prev)}
          >
            Disabled
          </Button>
        </div>
      </div>
    </section>
  )
}

export default function SwitchShowcasePage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="font-heading text-2xl font-bold text-start">Switch</h2>
        <p className="text-sm text-(--color-grey-vibrant)">
          Accessible two-state switch supporting controlled/uncontrolled modes, variants, sizes, and RTL layouts.
        </p>
      </header>

      <SwitchPlayground />

      <Separator />

      <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
        <h3 className="font-heading text-base font-semibold text-start">Settings List</h3>
        <div className="max-w-md space-y-3">
          <label className="flex items-center justify-between gap-4 text-sm">
            <span>Enable desktop notifications</span>
            <Switch defaultChecked variant="primary" />
          </label>
          <label className="flex items-center justify-between gap-4 text-sm">
            <span>Auto-save drafts</span>
            <Switch defaultChecked variant="secondary" />
          </label>
          <label className="flex items-center justify-between gap-4 text-sm opacity-60">
            <span>Locked enterprise policy</span>
            <Switch disabled defaultChecked />
          </label>
        </div>
      </section>
    </div>
  )
}
