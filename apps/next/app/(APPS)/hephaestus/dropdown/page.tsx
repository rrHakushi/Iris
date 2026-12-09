"use client"

import * as React from "react"
import {
  Button,
  ButtonGroup,
  Dropdown,
  DropdownCheckboxItem,
  DropdownContent,
  DropdownGroup,
  DropdownItem,
  DropdownLabel,
  DropdownRadioGroup,
  DropdownRadioItem,
  DropdownSeparator,
  DropdownShortcut,
  DropdownSub,
  DropdownSubContent,
  DropdownSubTrigger,
  DropdownTrigger,
  Separator,
} from "@NamelessLiberty/hephaestus"
import type {
  DropdownAlign,
  DropdownBorderRadius,
  DropdownEffect,
} from "@NamelessLiberty/hephaestus"
import {
  IconChevronDown,
  IconCopy,
  IconSettings,
  IconShare,
  IconTrash,
  IconUser,
} from "@NamelessLiberty/hephaestus/icons"

const ALIGNS: DropdownAlign[] = ["start", "center", "end"]
const RADII: DropdownBorderRadius[] = ["none", "s", "m", "l", "xl"]
const EFFECTS: DropdownEffect[] = ["none", "frost", "blur"]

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

function DropdownPlayground() {
  const [align, setAlign] = React.useState<DropdownAlign>("start")
  const [borderRadius, setBorderRadius] = React.useState<DropdownBorderRadius>("m")
  const [effect, setEffect] = React.useState<DropdownEffect>("none")
  const [showStatusBar, setShowStatusBar] = React.useState(true)
  const [themeMode, setThemeMode] = React.useState("dark")
  const [lastAction, setLastAction] = React.useState("None")

  return (
    <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-heading text-base font-semibold text-start">Playground</h3>
        <span className="font-mono text-xs text-(--color-dim-pastel)">
          Last action: {lastAction}
        </span>
      </div>

      <div className="flex min-h-32 items-center justify-center rounded-(--radius-md) border border-(--border) bg-gradient-to-br from-[color-mix(in_srgb,var(--color-primary-vibrant)_20%,var(--background))] via-(--background) to-[color-mix(in_srgb,var(--color-secondary-vibrant)_18%,var(--background))] p-6">
        <Dropdown>
          <DropdownTrigger variant="outline" endIcon={<IconChevronDown />}>
            Open Menu
          </DropdownTrigger>
          <DropdownContent align={align} borderRadius={borderRadius} effect={effect}>
            <DropdownLabel>Workspace</DropdownLabel>
            <DropdownGroup>
              <DropdownItem onSelect={() => setLastAction("Profile")}>
                <IconUser />
                Profile
                <DropdownShortcut>⌘P</DropdownShortcut>
              </DropdownItem>
              <DropdownItem onSelect={() => setLastAction("Settings")}>
                <IconSettings />
                Settings
                <DropdownShortcut>⌘,</DropdownShortcut>
              </DropdownItem>
            </DropdownGroup>
            <DropdownSeparator />
            <DropdownCheckboxItem
              checked={showStatusBar}
              onCheckedChange={setShowStatusBar}
            >
              Show Status Bar
            </DropdownCheckboxItem>
            <DropdownSeparator />
            <DropdownLabel inset>Theme</DropdownLabel>
            <DropdownRadioGroup value={themeMode} onValueChange={setThemeMode}>
              <DropdownRadioItem value="dark">Dark</DropdownRadioItem>
              <DropdownRadioItem value="light">Light</DropdownRadioItem>
              <DropdownRadioItem value="amoled">AMOLED</DropdownRadioItem>
            </DropdownRadioGroup>
            <DropdownSeparator />
            <DropdownSub>
              <DropdownSubTrigger>
                <IconShare />
                Share
              </DropdownSubTrigger>
              <DropdownSubContent borderRadius={borderRadius} effect={effect}>
                <DropdownItem onSelect={() => setLastAction("Copy link")}>
                  <IconCopy />
                  Copy Link
                </DropdownItem>
                <DropdownItem onSelect={() => setLastAction("Invite team")}>
                  Invite Team
                </DropdownItem>
              </DropdownSubContent>
            </DropdownSub>
            <DropdownSeparator />
            <DropdownItem variant="destructive" onSelect={() => setLastAction("Delete")}>
              <IconTrash />
              Delete Project
            </DropdownItem>
          </DropdownContent>
        </Dropdown>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <OptionRow label="Align" options={ALIGNS} value={align} onChange={setAlign} />
        <OptionRow
          label="Border Radius"
          options={RADII}
          value={borderRadius}
          onChange={setBorderRadius}
        />
        <OptionRow label="Effect" options={EFFECTS} value={effect} onChange={setEffect} />
      </div>
    </section>
  )
}

export default function DropdownShowcasePage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="font-heading text-2xl font-bold text-start">Dropdown</h2>
        <p className="text-sm text-(--color-dim-pastel)">
          Portal-positioned dropdown menu with groups, labels, shortcuts, checkbox/radio items, and nested submenus.
        </p>
      </header>

      <DropdownPlayground />

      <Separator />
    </div>
  )
}
