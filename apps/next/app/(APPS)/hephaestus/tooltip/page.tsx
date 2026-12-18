"use client"

import * as React from "react"
import { Button, ButtonGroup, Separator, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@NamelessLiberty/hephaestus"
import type { TooltipSide, TooltipVariant } from "@NamelessLiberty/hephaestus"

const SIDES: TooltipSide[] = ["top", "bottom", "left", "right"]
const VARIANTS: TooltipVariant[] = ["inverted", "default"]

function OptionRow<T extends string>({ label, options, value, onChange }: { label: string; options: T[]; value: T; onChange: (next: T) => void }) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium text-(--color-grey-vibrant)">{label}</p>
      <ButtonGroup size="xs" attached className="flex-wrap">
        {options.map((opt) => (
          <Button key={opt} variant={value === opt ? "primary" : "outline"} onClick={() => onChange(opt)}>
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

  return (
    <div className="max-w-4xl space-y-6 p-6 mx-auto">
      <header className="space-y-1 text-start">
        <h2 className="text-2xl font-bold tracking-tight font-heading">Tooltip</h2>
        <p className="text-sm text-(--color-grey-vibrant)">
          Hover and keyboard-focus tooltip bubble with <code>TooltipProvider</code>, <code>TooltipTrigger</code>, and <code>TooltipContent</code>.
        </p>
      </header>

      <section className="space-y-4 p-5 rounded-(--radius-lg) border border-(--border) bg-(--surface)">
        <h3 className="text-base font-semibold text-start font-heading">Playground</h3>

        <div className="min-h-36 p-6 flex items-center justify-center rounded-(--radius-md) border border-(--border) bg-gradient-to-br from-[color-mix(in_srgb,var(--color-primary-vibrant)_18%,var(--background))] via-(--background) to-[color-mix(in_srgb,var(--color-secondary-vibrant)_15%,var(--background))]">
          <TooltipProvider delayDuration={100}>
            <Tooltip>
              <TooltipTrigger>
                <Button variant="outline">Hover or focus me</Button>
              </TooltipTrigger>
              <TooltipContent side={side} variant={variant}>
                Hephaestus Tooltip ({side})
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>

        <div className="gap-3 md:grid-cols-2 grid">
          <OptionRow label="Side" options={SIDES} value={side} onChange={setSide} />
          <OptionRow label="Variant" options={VARIANTS} value={variant} onChange={setVariant} />
        </div>
      </section>

      <Separator />
    </div>
  )
}
