"use client"

import * as React from "react"
import { Button, ButtonGroup, Input, Separator } from "@NamelessLiberty/hephaestus"
import type {
  InputBorderRadius,
  InputEffect,
  InputSize,
  InputVariant,
} from "@NamelessLiberty/hephaestus"

const VARIANTS: InputVariant[] = ["default", "outline", "filled", "ghost"]
const SIZES: InputSize[] = ["xs", "s", "m", "l", "xl"]
const RADII: InputBorderRadius[] = ["none", "s", "m", "l", "xl"]
const EFFECTS: InputEffect[] = ["none", "frost", "blur"]

function InputPlayground() {
  const [variant, setVariant] = React.useState<InputVariant>("default")
  const [size, setSize] = React.useState<InputSize>("m")
  const [borderRadius, setBorderRadius] = React.useState<InputBorderRadius>("m")
  const [effect, setEffect] = React.useState<InputEffect>("none")
  const [invalid, setInvalid] = React.useState(false)
  const [disabled, setDisabled] = React.useState(false)

  return (
    <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
      <h3 className="font-heading text-base font-semibold text-start">Playground</h3>

      <div className="flex min-h-28 items-center justify-center rounded-(--radius-md) border border-(--border) bg-gradient-to-br from-[color-mix(in_srgb,var(--color-primary-vibrant)_20%,var(--background))] via-(--background) to-[color-mix(in_srgb,var(--color-secondary-vibrant)_18%,var(--background))] p-6">
        <div className="w-full max-w-sm">
          <Input
            variant={variant}
            size={size}
            borderRadius={borderRadius}
            effect={effect}
            invalid={invalid}
            disabled={disabled}
            placeholder="Type something..."
          />
        </div>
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
          <p className="text-xs font-medium text-(--color-dim-pastel)">Effect & States</p>
          <div className="flex flex-wrap gap-2">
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

const MIN_PASSWORD_LEN = 8
const MIN_NUMBER = 1
const MAX_NUMBER = 100

function validatePassword(val: string) {
  if (val.length === 0) return true
  if (val.length < MIN_PASSWORD_LEN) {
    return `Password must be at least ${MIN_PASSWORD_LEN} characters.`
  }
  if (!/\d/.test(val)) {
    return "Password must include at least one number."
  }
  return true
}

export default function InputShowcasePage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="font-heading text-2xl font-bold text-start">Input</h2>
        <p className="text-sm text-(--color-dim-pastel)">
          Native text input with variants, size scale, border radius tokens, surface effects, and built-in validation.
        </p>
      </header>

      <InputPlayground />

      <Separator />

      <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
        <h3 className="font-heading text-base font-semibold text-start">
          Validated Input Types
        </h3>
        <div className="grid max-w-md gap-3">
          <Input
            type="email"
            showError
            placeholder="Email (e.g. alex@namelessliberty.dev)"
          />
          <Input
            type="password"
            showError
            validate={validatePassword}
            placeholder="Password (min 8 chars + 1 number)"
          />
          <Input
            type="number"
            min={MIN_NUMBER}
            max={MAX_NUMBER}
            showError
            placeholder="Number (1 - 100)"
          />
          <Input type="url" showError placeholder="URL (https://example.com)" />
          <Input type="file" />
        </div>
      </section>
    </div>
  )
}
