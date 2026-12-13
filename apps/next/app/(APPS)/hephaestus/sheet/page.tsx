"use client"

import * as React from "react"
import {
  Button,
  ButtonGroup,
  Input,
  Label,
  Separator,
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@NamelessLiberty/hephaestus"
import type { SheetEffect, SheetSide, SheetSize } from "@NamelessLiberty/hephaestus"

const SIDES: SheetSide[] = ["top", "right", "bottom", "left"]
const SIZES: SheetSize[] = ["s", "m", "l", "xl", "full"]
const EFFECTS: SheetEffect[] = ["none", "frost", "blur"]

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

export default function SheetPage() {
  const [side, setSide] = React.useState<SheetSide>("right")
  const [size, setSize] = React.useState<SheetSize>("m")
  const [effect, setEffect] = React.useState<SheetEffect>("none")

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <header className="space-y-1 text-start">
        <h2 className="font-heading text-2xl font-bold tracking-tight">
          Sheet
        </h2>
        <p className="text-sm text-(--color-grey-vibrant)">
          Edge-anchored slide-over drawer composed from <code>Sheet</code>,{" "}
          <code>SheetTrigger</code>, <code>SheetContent</code>,{" "}
          <code>SheetHeader</code>, <code>SheetTitle</code>,{" "}
          <code>SheetDescription</code>, <code>SheetFooter</code>, and{" "}
          <code>SheetClose</code>.
        </p>
      </header>

      <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
        <h3 className="font-heading text-base font-semibold text-start">
          Playground
        </h3>

        <div className="flex min-h-32 items-center justify-center rounded-(--radius-md) border border-(--border) bg-gradient-to-br from-[color-mix(in_srgb,var(--color-primary-vibrant)_18%,var(--background))] via-(--background) to-[color-mix(in_srgb,var(--color-secondary-vibrant)_15%,var(--background))] p-6">
          <Sheet>
            <SheetTrigger variant="primary">Open {side} Sheet</SheetTrigger>
            <SheetContent side={side} size={size} effect={effect}>
              <SheetHeader>
                <SheetTitle>Edit Profile</SheetTitle>
                <SheetDescription>
                  Update your workspace details. Changes apply immediately when
                  saved.
                </SheetDescription>
              </SheetHeader>
              <div className="space-y-4 px-6">
                <div className="space-y-1.5">
                  <Label htmlFor="sheet-name">Name</Label>
                  <Input id="sheet-name" defaultValue="Ada Lovelace" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sheet-handle">Handle</Label>
                  <Input id="sheet-handle" defaultValue="@ada" />
                </div>
              </div>
              <SheetFooter>
                <SheetClose>Cancel</SheetClose>
                <SheetClose variant="primary">Save changes</SheetClose>
              </SheetFooter>
            </SheetContent>
          </Sheet>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <OptionRow label="Side" options={SIDES} value={side} onChange={setSide} />
          <OptionRow label="Size" options={SIZES} value={size} onChange={setSize} />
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
