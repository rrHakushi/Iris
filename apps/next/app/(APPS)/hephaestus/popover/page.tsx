"use client"

import * as React from "react"
import {
  Button,
  ButtonGroup,
  Input,
  Label,
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
  Separator,
} from "@NamelessLiberty/hephaestus"
import type {
  PopoverAlign,
  PopoverBorderRadius,
  PopoverEffect,
  PopoverSide,
} from "@NamelessLiberty/hephaestus"

const SIDES: PopoverSide[] = ["top", "bottom", "left", "right"]
const ALIGNS: PopoverAlign[] = ["start", "center", "end"]
const RADII: PopoverBorderRadius[] = ["none", "s", "m", "l", "xl"]
const EFFECTS: PopoverEffect[] = ["none", "frost", "blur"]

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

function PopoverPlayground() {
  const [side, setSide] = React.useState<PopoverSide>("bottom")
  const [align, setAlign] = React.useState<PopoverAlign>("center")
  const [borderRadius, setBorderRadius] =
    React.useState<PopoverBorderRadius>("l")
  const [effect, setEffect] = React.useState<PopoverEffect>("none")

  return (
    <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
      <h3 className="font-heading text-base font-semibold text-start">
        Playground
      </h3>

      <div className="flex min-h-36 items-center justify-center rounded-(--radius-md) border border-(--border) bg-gradient-to-br from-[color-mix(in_srgb,var(--color-primary-vibrant)_20%,var(--background))] via-(--background) to-[color-mix(in_srgb,var(--color-secondary-vibrant)_18%,var(--background))] p-6">
        <Popover>
          <PopoverTrigger variant="primary">Open Popover</PopoverTrigger>
          <PopoverContent
            side={side}
            align={align}
            borderRadius={borderRadius}
            effect={effect}
          >
            <PopoverHeader>
              <PopoverTitle>Dimensions</PopoverTitle>
              <PopoverDescription>
                Set the layout dimensions for the active layer.
              </PopoverDescription>
            </PopoverHeader>
            <div className="grid grid-cols-3 items-center gap-2">
              <Label htmlFor="popover-width" size="s">
                Width
              </Label>
              <Input
                id="popover-width"
                size="s"
                defaultValue="100%"
                className="col-span-2"
              />
            </div>
            <div className="flex justify-end">
              <PopoverClose>Done</PopoverClose>
            </div>
          </PopoverContent>
        </Popover>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <OptionRow label="Side" options={SIDES} value={side} onChange={setSide} />
        <OptionRow
          label="Align"
          options={ALIGNS}
          value={align}
          onChange={setAlign}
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
  )
}

export default function PopoverPage() {
  const [controlledOpen, setControlledOpen] = React.useState(false)

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <header className="space-y-1 text-start">
        <h2 className="font-heading text-2xl font-bold tracking-tight">
          Popover
        </h2>
        <p className="text-sm text-(--color-dim-pastel)">
          Portal-positioned floating panel with <code>PopoverTrigger</code>,{" "}
          <code>PopoverContent</code>, <code>PopoverHeader</code>,{" "}
          <code>PopoverTitle</code>, <code>PopoverDescription</code>, and{" "}
          <code>PopoverClose</code>.
        </p>
      </header>

      <PopoverPlayground />

      <Separator />

      <section className="space-y-3 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
        <h3 className="font-heading text-base font-semibold text-start">
          Controlled Mode
        </h3>
        <div className="flex items-center gap-3">
          <Popover open={controlledOpen} onOpenChange={setControlledOpen}>
            <PopoverTrigger variant="outline">
              Status: {controlledOpen ? "Open" : "Closed"}
            </PopoverTrigger>
            <PopoverContent align="start">
              <PopoverHeader>
                <PopoverTitle>Controlled Popover</PopoverTitle>
                <PopoverDescription>
                  Click outside, press Escape, or click Close to dismiss.
                </PopoverDescription>
              </PopoverHeader>
              <div className="flex justify-end">
                <PopoverClose variant="primary">Close</PopoverClose>
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </section>
    </div>
  )
}
