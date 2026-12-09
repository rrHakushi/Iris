"use client"

import * as React from "react"
import {
  Button,
  ButtonGroup,
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
  Separator,
} from "@NamelessLiberty/hephaestus"
import type {
  InputGroupBorderRadius,
  InputGroupEffect,
  InputGroupSize,
} from "@NamelessLiberty/hephaestus"
import {
  IconCheck,
  IconCopy,
  IconEye,
  IconEyeOff,
  IconSearch,
  IconSend,
} from "@NamelessLiberty/hephaestus/icons"

const SIZES: InputGroupSize[] = ["s", "m", "l"]
const RADII: InputGroupBorderRadius[] = ["none", "s", "m", "l", "xl"]
const EFFECTS: InputGroupEffect[] = ["none", "frost", "blur"]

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

function InputGroupPlayground() {
  const [size, setSize] = React.useState<InputGroupSize>("m")
  const [borderRadius, setBorderRadius] = React.useState<InputGroupBorderRadius>("m")
  const [effect, setEffect] = React.useState<InputGroupEffect>("none")
  const [invalid, setInvalid] = React.useState(false)
  const [disabled, setDisabled] = React.useState(false)
  const [copied, setCopied] = React.useState(false)

  return (
    <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
      <h3 className="font-heading text-base font-semibold text-start">Playground</h3>

      <div className="flex min-h-28 items-center justify-center rounded-(--radius-md) border border-(--border) bg-gradient-to-br from-[color-mix(in_srgb,var(--color-primary-vibrant)_20%,var(--background))] via-(--background) to-[color-mix(in_srgb,var(--color-secondary-vibrant)_18%,var(--background))] p-6">
        <div className="w-full max-w-md">
          <InputGroup
            size={size}
            borderRadius={borderRadius}
            effect={effect}
            invalid={invalid}
            disabled={disabled}
          >
            <InputGroupAddon align="inline-start">
              <InputGroupText>https://</InputGroupText>
            </InputGroupAddon>
            <InputGroupInput placeholder="namelessliberty.dev" />
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size="icon-xs"
                aria-label="Copy URL"
                onClick={() => setCopied((prev) => !prev)}
              >
                {copied ? <IconCheck /> : <IconCopy />}
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <OptionRow label="Size" options={SIZES} value={size} onChange={setSize} />
        <OptionRow
          label="Border Radius"
          options={RADII}
          value={borderRadius}
          onChange={setBorderRadius}
        />
        <OptionRow label="Effect" options={EFFECTS} value={effect} onChange={setEffect} />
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
          </div>
        </div>
      </div>
    </section>
  )
}

export default function InputGroupShowcasePage() {
  const [showPassword, setShowPassword] = React.useState(false)

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="font-heading text-2xl font-bold text-start">Input Group</h2>
        <p className="text-sm text-(--color-dim-pastel)">
          Composite input container supporting inline and block addons, text labels, action buttons, and textareas.
        </p>
      </header>

      <InputGroupPlayground />

      <Separator />

      <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
        <h3 className="font-heading text-base font-semibold text-start">
          Common Compositions
        </h3>
        <div className="grid max-w-md gap-4">
          <InputGroup>
            <InputGroupAddon align="inline-start">
              <IconSearch />
            </InputGroupAddon>
            <InputGroupInput placeholder="Search components..." />
            <InputGroupAddon align="inline-end">
              <InputGroupText className="font-mono text-xs">⌘K</InputGroupText>
            </InputGroupAddon>
          </InputGroup>

          <InputGroup>
            <InputGroupInput
              type={showPassword ? "text" : "password"}
              placeholder="Secret API key"
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size="icon-xs"
                aria-label="Toggle visibility"
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? <IconEyeOff /> : <IconEye />}
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>

          <InputGroup>
            <InputGroupAddon align="block-start">
              <InputGroupText className="text-xs">Prompt</InputGroupText>
            </InputGroupAddon>
            <InputGroupTextarea placeholder="Describe what you want to build..." />
            <InputGroupAddon align="block-end" className="justify-between">
              <InputGroupText className="text-xs">Markdown supported</InputGroupText>
              <InputGroupButton variant="primary" size="xs" startIcon={<IconSend />}>
                Send
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </div>
      </section>
    </div>
  )
}
