"use client"

import * as React from "react"
import {
  Button,
  ButtonGroup,
  Progress,
  ProgressLabel,
  ProgressValue,
  Separator,
} from "@NamelessLiberty/hephaestus"
import type { ProgressSize, ProgressVariant } from "@NamelessLiberty/hephaestus"

const VARIANTS: ProgressVariant[] = [
  "primary",
  "secondary",
  "positive",
  "warning",
  "negative",
  "dim",
]
const SIZES: ProgressSize[] = ["s", "m", "l"]
const DEFAULT_PROGRESS = 64
const STEP_DELTA = 10
const MAX_PROGRESS = 100
const UPLOAD_VALUE = 82
const STORAGE_VALUE = 45
const QUOTA_VALUE = 92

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

function ProgressPlayground() {
  const [variant, setVariant] = React.useState<ProgressVariant>("primary")
  const [size, setSize] = React.useState<ProgressSize>("m")
  const [value, setValue] = React.useState(DEFAULT_PROGRESS)
  const [indeterminate, setIndeterminate] = React.useState(false)

  return (
    <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
      <h3 className="font-heading text-base font-semibold text-start">Playground</h3>

      <div className="flex min-h-28 items-center justify-center rounded-(--radius-md) border border-(--border) bg-(--background) p-6">
        <div className="w-full max-w-md">
          <Progress
            value={indeterminate ? null : value}
            isIndeterminate={indeterminate}
            variant={variant}
            size={size}
          >
            <ProgressLabel>
              {indeterminate ? "Syncing workspace..." : "Build progress"}
            </ProgressLabel>
            <ProgressValue />
          </Progress>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <OptionRow
          label="Variant"
          options={VARIANTS}
          value={variant}
          onChange={setVariant}
        />
        <OptionRow label="Size" options={SIZES} value={size} onChange={setSize} />
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-(--color-grey-vibrant)">Controls</p>
          <div className="flex flex-wrap gap-2">
            <Button
              size="xs"
              variant="outline"
              onClick={() => setValue((v) => Math.max(0, v - STEP_DELTA))}
            >
              -{STEP_DELTA}%
            </Button>
            <Button
              size="xs"
              variant="outline"
              onClick={() => setValue((v) => Math.min(MAX_PROGRESS, v + STEP_DELTA))}
            >
              +{STEP_DELTA}%
            </Button>
            <Button
              size="xs"
              variant={indeterminate ? "primary" : "outline"}
              onClick={() => setIndeterminate((prev) => !prev)}
            >
              Indeterminate
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}

export default function ProgressShowcasePage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="font-heading text-2xl font-bold text-start">Progress</h2>
        <p className="text-sm text-(--color-grey-vibrant)">
          Determinate and indeterminate progress bars with labels, formatted values, and semantic variants.
        </p>
      </header>

      <ProgressPlayground />

      <Separator />

      <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
        <h3 className="font-heading text-base font-semibold text-start">Examples</h3>
        <div className="grid max-w-md gap-5">
          <Progress value={UPLOAD_VALUE} variant="positive">
            <ProgressLabel>Upload complete</ProgressLabel>
            <ProgressValue />
          </Progress>
          <Progress value={STORAGE_VALUE} variant="secondary">
            <ProgressLabel>Storage used</ProgressLabel>
            <ProgressValue />
          </Progress>
          <Progress value={QUOTA_VALUE} variant="warning">
            <ProgressLabel>API rate quota</ProgressLabel>
            <ProgressValue />
          </Progress>
        </div>
      </section>
    </div>
  )
}
