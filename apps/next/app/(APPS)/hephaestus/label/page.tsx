"use client"

import * as React from "react"
import {
  Button,
  ButtonGroup,
  Checkbox,
  Input,
  Label,
  Separator,
} from "@NamelessLiberty/hephaestus"
import type { LabelSize } from "@NamelessLiberty/hephaestus"

const SIZES: LabelSize[] = ["s", "m", "l"]

export default function LabelPage() {
  const [size, setSize] = React.useState<LabelSize>("m")
  const [required, setRequired] = React.useState(true)
  const [disabled, setDisabled] = React.useState(false)

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <header className="space-y-1 text-start">
        <h2 className="font-heading text-2xl font-bold tracking-tight">
          Label
        </h2>
        <p className="text-sm text-(--color-grey-vibrant)">
          Accessible form label with size presets, required indicator, and peer
          disabled state awareness.
        </p>
      </header>

      <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
        <h3 className="font-heading text-base font-semibold text-start">
          Playground
        </h3>

        <div className="flex flex-col gap-2 rounded-(--radius-md) border border-(--border) bg-(--background) p-5">
          <Label htmlFor="label-demo-input" size={size} required={required}>
            Display Name
          </Label>
          <Input
            id="label-demo-input"
            placeholder="Enter your display name"
            disabled={disabled}
            className="peer max-w-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-(--color-grey-vibrant)">Size</p>
            <ButtonGroup size="xs" attached>
              {SIZES.map((opt) => (
                <Button
                  key={opt}
                  variant={size === opt ? "primary" : "outline"}
                  onClick={() => setSize(opt)}
                >
                  {opt}
                </Button>
              ))}
            </ButtonGroup>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-medium text-(--color-grey-vibrant)">
              Options
            </p>
            <div className="flex gap-2">
              <Button
                size="xs"
                variant={required ? "primary" : "outline"}
                onClick={() => setRequired((p) => !p)}
              >
                Required: {required ? "On" : "Off"}
              </Button>
              <Button
                size="xs"
                variant={disabled ? "secondary" : "outline"}
                onClick={() => setDisabled((p) => !p)}
              >
                Peer Disabled: {disabled ? "On" : "Off"}
              </Button>
            </div>
          </div>
        </div>
      </section>

      <Separator />

      <section className="space-y-3 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
        <h3 className="font-heading text-base font-semibold text-start">
          With Checkbox
        </h3>
        <div className="flex items-center gap-2.5">
          <Checkbox id="label-terms" defaultChecked />
          <Label htmlFor="label-terms">Accept terms and conditions</Label>
        </div>
      </section>
    </div>
  )
}
