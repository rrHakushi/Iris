"use client"

import * as React from "react"
import {
  Button,
  ButtonGroup,
  InputCode,
  InputCodeGroup,
  InputCodeSeparator,
  InputCodeSlot,
  Separator,
} from "@NamelessLiberty/hephaestus"
import type {
  InputCodeBorderRadius,
  InputCodeSize,
} from "@NamelessLiberty/hephaestus"

const SIZES: InputCodeSize[] = ["s", "m", "l"]
const RADII: InputCodeBorderRadius[] = ["none", "s", "m", "l", "xl"]
const THREE_CHARS = 3
const FOUR_CHARS = 4
const SIX_CHARS = 6
const EIGHT_CHARS = 8
const TWELVE_CHARS = 12
const LENGTHS = [FOUR_CHARS, SIX_CHARS, EIGHT_CHARS, TWELVE_CHARS] as const
const DEFAULT_LENGTH = EIGHT_CHARS
const ALPHANUMERIC_PATTERN = /^[a-zA-Z0-9]$/

function OptionRow<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: readonly T[]
  value: T
  onChange: (next: T) => void
}) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium text-(--color-dim-pastel)">{label}</p>
      <ButtonGroup size="xs" attached>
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

function getGroupSize(length: number): number {
  if (length <= FOUR_CHARS) return length
  if (length % FOUR_CHARS === 0) return FOUR_CHARS
  if (length % THREE_CHARS === 0) return THREE_CHARS
  return Math.ceil(length / 2)
}

function renderSegmentedSlots(length: number) {
  const groupSize = getGroupSize(length)
  const groups: number[][] = []
  for (let i = 0; i < length; i += groupSize) {
    groups.push(
      Array.from({ length: Math.min(groupSize, length - i) }, (_, offset) => i + offset)
    )
  }

  return groups.map((indices, groupIdx) => (
    <React.Fragment key={groupIdx}>
      {groupIdx > 0 ? <InputCodeSeparator /> : null}
      <InputCodeGroup>
        {indices.map((slotIndex) => (
          <InputCodeSlot key={slotIndex} index={slotIndex} />
        ))}
      </InputCodeGroup>
    </React.Fragment>
  ))
}

function InputCodePlayground() {
  const [length, setLength] = React.useState<number>(DEFAULT_LENGTH)
  const [size, setSize] = React.useState<InputCodeSize>("m")
  const [borderRadius, setBorderRadius] = React.useState<InputCodeBorderRadius>("m")
  const [invalid, setInvalid] = React.useState(false)
  const [disabled, setDisabled] = React.useState(false)
  const [value, setValue] = React.useState("")
  const [completed, setCompleted] = React.useState(false)

  return (
    <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-heading text-base font-semibold text-start">Playground</h3>
        <span className="font-mono text-xs text-(--color-dim-pastel)">
          Value: &quot;{value}&quot; {completed ? "(complete)" : ""}
        </span>
      </div>

      <div className="flex min-h-32 items-center justify-center rounded-(--radius-md) border border-(--border) bg-(--background) p-6">
        <InputCode
          maxLength={length}
          pattern={ALPHANUMERIC_PATTERN}
          uppercase
          size={size}
          borderRadius={borderRadius}
          invalid={invalid}
          disabled={disabled}
          value={value}
          onChange={(next) => {
            setValue(next)
            setCompleted(false)
          }}
          onComplete={() => setCompleted(true)}
        >
          {renderSegmentedSlots(length)}
        </InputCode>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-(--color-dim-pastel)">Length</p>
          <ButtonGroup size="xs" attached>
            {LENGTHS.map((len) => (
              <Button
                key={len}
                variant={length === len ? "primary" : "outline"}
                onClick={() => {
                  setLength(len)
                  setValue((prev) => prev.slice(0, len))
                  setCompleted(false)
                }}
              >
                {len} chars
              </Button>
            ))}
          </ButtonGroup>
        </div>

        <OptionRow label="Size" options={SIZES} value={size} onChange={setSize} />
        <OptionRow
          label="Border Radius"
          options={RADII}
          value={borderRadius}
          onChange={setBorderRadius}
        />

        <div className="space-y-1.5">
          <p className="text-xs font-medium text-(--color-dim-pastel)">States</p>
          <div className="flex flex-wrap gap-2">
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
            <Button
              size="xs"
              variant="outline"
              onClick={() => {
                setValue("")
                setCompleted(false)
              }}
            >
              Clear
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}

export default function InputCodeShowcasePage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="font-heading text-2xl font-bold text-start">Input Code</h2>
        <p className="text-sm text-(--color-dim-pastel)">
          Zero-dependency segmented code input supporting arbitrary lengths (4, 6, 8, 12+ digits or letters), uppercase normalization, separators, and autofill.
        </p>
      </header>

      <InputCodePlayground />

      <Separator />

      <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
        <h3 className="font-heading text-base font-semibold text-start">
          4-Character PIN & 8-Character Recovery Code
        </h3>
        <div className="space-y-4">
          <InputCode maxLength={FOUR_CHARS} defaultValue="A7" uppercase>
            <InputCodeGroup>
              <InputCodeSlot index={0} />
              <InputCodeSlot index={1} />
              <InputCodeSlot index={2} />
              <InputCodeSlot index={3} />
            </InputCodeGroup>
          </InputCode>

          <InputCode maxLength={DEFAULT_LENGTH} defaultValue="IRIS2026" uppercase>
            {renderSegmentedSlots(DEFAULT_LENGTH)}
          </InputCode>
        </div>
      </section>
    </div>
  )
}
