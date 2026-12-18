"use client"

import * as React from "react"
import { Button, ButtonGroup, Separator, Switch } from "@NamelessLiberty/hephaestus"
import type { SwitchSize, SwitchVariant } from "@NamelessLiberty/hephaestus"

const VARIANTS: SwitchVariant[] = ["primary", "secondary", "dim"]
const SIZES: SwitchSize[] = ["s", "m", "l"]

function OptionRow<T extends string>({ label, options, value, onChange }: { label: string; options: T[]; value: T; onChange: (next: T) => void }) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium text-(--color-grey-vibrant)">{label}</p>
      <ButtonGroup size="xs" attached>
        {options.map((opt) => (
          <Button key={opt} variant={value === opt ? "primary" : "outline"} onClick={() => onChange(opt)}>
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
    <section className="space-y-4 p-5 rounded-(--radius-lg) border border-(--border) bg-(--surface)">
      <div className="gap-2 flex flex-wrap items-center justify-between">
        <h3 className="text-base font-semibold text-start font-heading">Playground</h3>
        <span className="text-xs font-mono text-(--color-grey-vibrant)">Checked: {String(checked)}</span>
      </div>

      <div className="min-h-28 p-6 flex items-center justify-center rounded-(--radius-md) border border-(--border) bg-(--background)">
        <Switch aria-label="Interactive switch" variant={variant} size={size} checked={checked} disabled={disabled} onCheckedChange={setChecked} />
      </div>

      <div className="gap-3 md:grid-cols-3 grid">
        <OptionRow label="Variant" options={VARIANTS} value={variant} onChange={setVariant} />
        <OptionRow label="Size" options={SIZES} value={size} onChange={setSize} />
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-(--color-grey-vibrant)">State</p>
          <Button size="xs" variant={disabled ? "destructive" : "outline"} onClick={() => setDisabled((prev) => !prev)}>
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
        <h2 className="text-2xl font-bold text-start font-heading">Switch</h2>
        <p className="text-sm text-(--color-grey-vibrant)">Accessible two-state switch supporting controlled/uncontrolled modes, variants, sizes, and RTL layouts.</p>
      </header>

      <SwitchPlayground />

      <Separator />

      <section className="space-y-4 p-5 rounded-(--radius-lg) border border-(--border) bg-(--surface)">
        <h3 className="text-base font-semibold text-start font-heading">Settings List</h3>
        <div className="max-w-md space-y-3">
          <label className="gap-4 text-sm flex items-center justify-between">
            <span>Enable desktop notifications</span>
            <Switch defaultChecked variant="primary" />
          </label>
          <label className="gap-4 text-sm flex items-center justify-between">
            <span>Auto-save drafts</span>
            <Switch defaultChecked variant="secondary" />
          </label>
          <label className="gap-4 text-sm flex items-center justify-between opacity-60">
            <span>Locked enterprise policy</span>
            <Switch disabled defaultChecked />
          </label>
        </div>
      </section>
    </div>
  )
}
