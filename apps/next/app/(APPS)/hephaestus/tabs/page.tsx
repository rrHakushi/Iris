"use client"

import * as React from "react"
import {
  Button,
  ButtonGroup,
  Separator,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@NamelessLiberty/hephaestus"
import type {
  TabsOrientation,
  TabsSize,
  TabsVariant,
} from "@NamelessLiberty/hephaestus"
import { IconBell, IconSettings, IconUser } from "@NamelessLiberty/hephaestus/icons"

const VARIANTS: TabsVariant[] = ["default", "line", "pill"]
const SIZES: TabsSize[] = ["s", "m", "l"]
const ORIENTATIONS: TabsOrientation[] = ["horizontal", "vertical"]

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

function TabsPlayground() {
  const [variant, setVariant] = React.useState<TabsVariant>("default")
  const [size, setSize] = React.useState<TabsSize>("m")
  const [orientation, setOrientation] = React.useState<TabsOrientation>("horizontal")

  return (
    <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
      <h3 className="font-heading text-base font-semibold text-start">Playground</h3>

      <div className="rounded-(--radius-md) border border-(--border) bg-(--background) p-5">
        <Tabs defaultValue="account" orientation={orientation}>
          <TabsList variant={variant} size={size}>
            <TabsTrigger value="account" startIcon={<IconUser />}>
              Account
            </TabsTrigger>
            <TabsTrigger value="notifications" startIcon={<IconBell />}>
              Notifications
            </TabsTrigger>
            <TabsTrigger value="settings" startIcon={<IconSettings />}>
              Settings
            </TabsTrigger>
          </TabsList>
          <TabsContent
            value="account"
            className="rounded-(--radius-md) border border-(--border) bg-(--surface) p-4"
          >
            Manage your profile, display name, and workspace identity.
          </TabsContent>
          <TabsContent
            value="notifications"
            className="rounded-(--radius-md) border border-(--border) bg-(--surface) p-4"
          >
            Configure alert delivery channels and digest schedules.
          </TabsContent>
          <TabsContent
            value="settings"
            className="rounded-(--radius-md) border border-(--border) bg-(--surface) p-4"
          >
            Update theme preferences, keyboard shortcuts, and API tokens.
          </TabsContent>
        </Tabs>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <OptionRow
          label="Variant"
          options={VARIANTS}
          value={variant}
          onChange={setVariant}
        />
        <OptionRow label="Size" options={SIZES} value={size} onChange={setSize} />
        <OptionRow
          label="Orientation"
          options={ORIENTATIONS}
          value={orientation}
          onChange={setOrientation}
        />
      </div>
    </section>
  )
}

export default function TabsShowcasePage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="font-heading text-2xl font-bold text-start">Tabs</h2>
        <p className="text-sm text-(--color-grey-vibrant)">
          Accessible tabbed navigation with default, line, and pill styles in horizontal and vertical layouts.
        </p>
      </header>

      <TabsPlayground />

      <Separator />
    </div>
  )
}
