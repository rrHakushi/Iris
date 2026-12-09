"use client"

import * as React from "react"
import {
  Button,
  ButtonGroup,
  Separator,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@NamelessLiberty/hephaestus"
import type {
  TooltipBorderRadius,
  TooltipEffect,
  TooltipSide,
  TooltipVariant,
} from "@NamelessLiberty/hephaestus"

const SIDES: TooltipSide[] = ["top", "bottom", "left", "right"]
const VARIANTS: TooltipVariant[] = ["inverted", "default"]
const RADII: TooltipBorderRadius[] = ["none", "s", "m", "l", "xl"]
const EFFECTS: TooltipEffect[] = ["none", "frost", "blur"]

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

export default function TooltipPage() {
  const [side, setSide] = React.useState<TooltipSide>("top")
  const [variant, setVariant] = React.useState<TooltipVariant>("inverted")
  const [borderRadius, setBorderRadius] =
    React.useState<TooltipBorderRadius>("m")
  const [effect, setEffect] = React.useState<TooltipEffect>("none")

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <header className="space-y-1 text-start">
        <h2 className="font-heading text-2xl font-bold tracking-tight">
          Tooltip
        </h2>
        <p className="text-sm text-(--color-dim-pastel)">
          Hover and keyboard-focus tooltip bubble with{" "}
          <code>TooltipProvider</code>, <code>TooltipTrigger</code>, and{" "}
          <code>TooltipContent</code>.
        </p>
      </header>

      <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
        <h3 className="font-heading text-base font-semibold text-start">
          Playground
        </h3>

        <div className="flex min-h-36 items-center justify-center rounded-(--radius-md) border border-(--border) bg-gradient-to-br from-[color-mix(in_srgb,var(--color-primary-vibrant)_18%,var(--background))] via-(--background) to-[color-mix(in_srgb,var(--color-secondary-vibrant)_15%,var(--background))] p-6">
          <TooltipProvider delayDuration={100}>
            <Tooltip>
              <TooltipTrigger>
                <Button variant="outline">Hover or focus me</Button>
              </TooltipTrigger>
              <TooltipContent
                side={side}
                variant={variant}
                borderRadius={borderRadius}
                effect={effect}
              >
                Hephaestus Tooltip ({side})
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <OptionRow label="Side" options={SIDES} value={side} onChange={setSide} />
          <OptionRow
            label="Variant"
            options={VARIANTS}
            value={variant}
            onChange={setVariant}
          />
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
        </div>
      </section>

      <Separator />
    </div>
  )
}
