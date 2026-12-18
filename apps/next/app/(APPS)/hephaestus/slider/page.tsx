"use client"

import * as React from "react"
import { Button, ButtonGroup, Separator, Slider } from "@NamelessLiberty/hephaestus"
import type { SliderOrientation, SliderSize, SliderVariant } from "@NamelessLiberty/hephaestus"

const SIZES: SliderSize[] = ["s", "m", "l"]
const VARIANTS: SliderVariant[] = ["primary", "secondary", "dim"]
const ORIENTATIONS: SliderOrientation[] = ["horizontal", "vertical"]
const DEFAULT_SINGLE_VALUE = 45
const DEFAULT_RANGE_START = 25
const DEFAULT_RANGE_END = 75
const DEFAULT_RANGE: number[] = [DEFAULT_RANGE_START, DEFAULT_RANGE_END]
const VOLUME_DEFAULT = 65
const BRIGHTNESS_DEFAULT = 80
const STEP_FIVE = 5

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

function SliderPlayground() {
  const [size, setSize] = React.useState<SliderSize>("m")
  const [variant, setVariant] = React.useState<SliderVariant>("primary")
  const [orientation, setOrientation] = React.useState<SliderOrientation>("horizontal")
  const [rangeMode, setRangeMode] = React.useState(false)
  const [disabled, setDisabled] = React.useState(false)
  const [singleValue, setSingleValue] = React.useState<number[]>([DEFAULT_SINGLE_VALUE])
  const [rangeValue, setRangeValue] = React.useState<number[]>(DEFAULT_RANGE)

  const activeValue = rangeMode ? rangeValue : singleValue

  return (
    <section className="space-y-4 p-5 rounded-(--radius-lg) border border-(--border) bg-(--surface)">
      <div className="gap-2 flex flex-wrap items-center justify-between">
        <h3 className="text-base font-semibold text-start font-heading">Playground</h3>
        <span className="text-xs font-mono text-(--color-grey-vibrant)">Value: [{activeValue.join(", ")}]</span>
      </div>

      <div className="min-h-44 p-6 flex items-center justify-center rounded-(--radius-md) border border-(--border) bg-(--background)">
        <div className={orientation === "vertical" ? "h-40 flex items-center justify-center" : "max-w-md w-full"}>
          <Slider aria-label="Interactive slider" size={size} variant={variant} orientation={orientation} disabled={disabled} value={activeValue} onValueChange={rangeMode ? setRangeValue : setSingleValue} />
        </div>
      </div>

      <div className="gap-3 md:grid-cols-2 grid">
        <OptionRow label="Variant" options={VARIANTS} value={variant} onChange={setVariant} />
        <OptionRow label="Size" options={SIZES} value={size} onChange={setSize} />
        <OptionRow label="Orientation" options={ORIENTATIONS} value={orientation} onChange={setOrientation} />
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-(--color-grey-vibrant)">Options</p>
          <div className="gap-2 flex flex-wrap">
            <Button size="xs" variant={rangeMode ? "primary" : "outline"} onClick={() => setRangeMode((prev) => !prev)}>
              Range (2 thumbs)
            </Button>
            <Button size="xs" variant={disabled ? "destructive" : "outline"} onClick={() => setDisabled((prev) => !prev)}>
              Disabled
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}

export default function SliderShowcasePage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="text-2xl font-bold text-start font-heading">Slider</h2>
        <p className="text-sm text-(--color-grey-vibrant)">Accessible single-value and multi-thumb range sliders with horizontal and vertical orientations.</p>
      </header>

      <SliderPlayground />

      <Separator />

      <section className="space-y-4 p-5 rounded-(--radius-lg) border border-(--border) bg-(--surface)">
        <h3 className="text-base font-semibold text-start font-heading">Presets</h3>
        <div className="max-w-md gap-5 grid">
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-(--color-grey-vibrant)">Audio Volume (step {STEP_FIVE})</span>
            <Slider aria-label="Audio Volume" defaultValue={VOLUME_DEFAULT} step={STEP_FIVE} variant="primary" />
          </div>
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-(--color-grey-vibrant)">Display Brightness (secondary)</span>
            <Slider aria-label="Display Brightness" defaultValue={BRIGHTNESS_DEFAULT} variant="secondary" size="l" />
          </div>
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-(--color-grey-vibrant)">Price Range (two thumbs)</span>
            <Slider aria-label="Price Range" defaultValue={DEFAULT_RANGE} variant="dim" />
          </div>
        </div>
      </section>
    </div>
  )
}
