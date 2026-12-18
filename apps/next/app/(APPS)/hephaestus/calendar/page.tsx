"use client"

import * as React from "react"
import { Button, ButtonGroup, Calendar, Separator } from "@NamelessLiberty/hephaestus"
import type { CalendarCaptionLayout, CalendarDateRange, CalendarEffect, CalendarMode } from "@NamelessLiberty/hephaestus"

const MODES: CalendarMode[] = ["single", "range", "multiple"]
const CAPTIONS: CalendarCaptionLayout[] = ["label", "dropdown"]
const EFFECTS: CalendarEffect[] = ["none", "frost", "blur"]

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

function formatSelection(val: Date | CalendarDateRange | Date[] | undefined): string {
  if (!val) return "None"
  if (val instanceof Date) return val.toLocaleDateString()
  if (Array.isArray(val)) return `${val.length} date(s)`
  const fromStr = val.from ? val.from.toLocaleDateString() : "?"
  const toStr = val.to ? val.to.toLocaleDateString() : "..."
  return `${fromStr} → ${toStr}`
}

function CalendarPlayground() {
  const [mode, setMode] = React.useState<CalendarMode>("single")
  const [captionLayout, setCaptionLayout] = React.useState<CalendarCaptionLayout>("label")
  const [effect, setEffect] = React.useState<CalendarEffect>("none")
  const [twoMonths, setTwoMonths] = React.useState(false)
  const [selected, setSelected] = React.useState<Date | CalendarDateRange | Date[] | undefined>(() => new Date())

  return (
    <section className="space-y-4 p-5 rounded-(--radius-lg) border border-(--border) bg-(--surface)">
      <div className="gap-2 flex flex-wrap items-center justify-between">
        <h3 className="text-base font-semibold text-start font-heading">Playground</h3>
        <span className="text-xs font-mono text-(--color-grey-vibrant)">Selected: {formatSelection(selected)}</span>
      </div>

      <div className="min-h-40 p-6 flex items-center justify-center rounded-(--radius-md) border border-(--border) bg-gradient-to-br from-[color-mix(in_srgb,var(--color-primary-vibrant)_20%,var(--background))] via-(--background) to-[color-mix(in_srgb,var(--color-secondary-vibrant)_18%,var(--background))]">
        <Calendar mode={mode} captionLayout={captionLayout} effect={effect} numberOfMonths={twoMonths ? 2 : 1} selected={selected} onSelect={setSelected} />
      </div>

      <div className="gap-3 md:grid-cols-2 grid">
        <OptionRow
          label="Mode"
          options={MODES}
          value={mode}
          onChange={(next) => {
            setMode(next)
            setSelected(undefined)
          }}
        />
        <OptionRow label="Caption Layout" options={CAPTIONS} value={captionLayout} onChange={setCaptionLayout} />
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-(--color-grey-vibrant)">Effect & Layout</p>
          <div className="gap-2 flex flex-wrap">
            <ButtonGroup size="xs" attached>
              {EFFECTS.map((ef) => (
                <Button key={ef} variant={effect === ef ? "primary" : "outline"} onClick={() => setEffect(ef)}>
                  {ef}
                </Button>
              ))}
            </ButtonGroup>
            <Button size="xs" variant={twoMonths ? "primary" : "outline"} onClick={() => setTwoMonths((prev) => !prev)}>
              2 Months
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}

export default function CalendarShowcasePage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="text-2xl font-bold text-start font-heading">Calendar</h2>
        <p className="text-sm text-(--color-grey-vibrant)">Zero-dependency date picker supporting single, range, and multi-date selection with dropdown or label navigation.</p>
      </header>

      <CalendarPlayground />

      <Separator />
    </div>
  )
}
