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
import type { DropdownAlign } from "@NamelessLiberty/hephaestus"
import { IconChevronDown, IconCopy, IconSettings, IconShare, IconTrash, IconUser } from "@NamelessLiberty/hephaestus/icons"

const ALIGNS: DropdownAlign[] = ["start", "center", "end"]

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

function DropdownPlayground() {
  const [align, setAlign] = React.useState<DropdownAlign>("start")
  const [showStatusBar, setShowStatusBar] = React.useState(true)
  const [themeMode, setThemeMode] = React.useState("dark")
  const [lastAction, setLastAction] = React.useState("None")

  return (
    <section className="space-y-4 p-5 rounded-(--radius-lg) border border-(--border) bg-(--surface)">
      <div className="gap-2 flex flex-wrap items-center justify-between">
        <h3 className="text-base font-semibold text-start font-heading">Playground</h3>
        <span className="text-xs font-mono text-(--color-grey-vibrant)">Last action: {lastAction}</span>
      </div>

      <div className="min-h-32 p-6 flex items-center justify-center rounded-(--radius-md) border border-(--border) bg-gradient-to-br from-[color-mix(in_srgb,var(--color-primary-vibrant)_20%,var(--background))] via-(--background) to-[color-mix(in_srgb,var(--color-secondary-vibrant)_18%,var(--background))]">
        <Dropdown>
          <DropdownTrigger variant="outline" endIcon={<IconChevronDown />}>
            Open Menu
          </DropdownTrigger>
          <DropdownContent align={align}>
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
            <DropdownCheckboxItem checked={showStatusBar} onCheckedChange={setShowStatusBar}>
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
              <DropdownSubContent>
                <DropdownItem onSelect={() => setLastAction("Copy link")}>
                  <IconCopy />
                  Copy Link
                </DropdownItem>
                <DropdownItem onSelect={() => setLastAction("Invite team")}>Invite Team</DropdownItem>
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

      <div className="gap-3 md:grid-cols-2 grid">
        <OptionRow label="Align" options={ALIGNS} value={align} onChange={setAlign} />
      </div>
    </section>
  )
}

export default function DropdownShowcasePage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="text-2xl font-bold text-start font-heading">Dropdown</h2>
        <p className="text-sm text-(--color-grey-vibrant)">Portal-positioned dropdown menu with groups, labels, shortcuts, checkbox/radio items, and nested submenus.</p>
      </header>

      <DropdownPlayground />

      <Separator />
    </div>
  )
}
