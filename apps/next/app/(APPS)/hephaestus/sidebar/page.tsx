"use client"

import * as React from "react"
import {
  Badge,
  Button,
  ButtonGroup,
  Separator,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarNav,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@NamelessLiberty/hephaestus"
import type {
  SidebarCollapsible,
  SidebarConfig,
  SidebarEffect,
  SidebarPosition,
  SidebarVariant,
} from "@NamelessLiberty/hephaestus"
import {
  IconBook,
  IconChartBar,
  IconFolder,
  IconHome,
  IconSettings,
  IconUsers,
} from "@NamelessLiberty/hephaestus/icons"

const POSITIONS: SidebarPosition[] = ["left", "right", "top", "bottom"]
const VARIANTS: SidebarVariant[] = ["sidebar", "floating", "inset"]
const COLLAPSIBLES: SidebarCollapsible[] = ["icon", "offcanvas", "none"]
const EFFECTS: SidebarEffect[] = ["none", "frost", "blur"]
const DEMO_BADGE_COUNT = 4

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

function buildSidebarConfig(
  activeId: string,
  setActiveId: (id: string) => void
): SidebarConfig {
  return [
    {
      id: "core",
      label: "Workspace",
      items: [
        {
          id: "overview",
          label: "Overview",
          icon: <IconHome />,
          isActive: activeId === "overview",
          onClick: () => setActiveId("overview"),
        },
        {
          id: "analytics",
          label: "Analytics",
          icon: <IconChartBar />,
          badge: DEMO_BADGE_COUNT,
          isActive: activeId === "analytics",
          onClick: () => setActiveId("analytics"),
        },
        {
          id: "projects",
          label: "Projects",
          icon: <IconFolder />,
          children: [
            {
              id: "hephaestus",
              label: "Hephaestus UI",
              icon: <IconBook />,
              isActive: activeId === "hephaestus",
              onClick: () => setActiveId("hephaestus"),
            },
            {
              id: "members",
              label: "Team Members",
              icon: <IconUsers />,
              isActive: activeId === "members",
              onClick: () => setActiveId("members"),
            },
          ],
        },
      ],
    },
    {
      id: "system",
      label: "System",
      items: [
        {
          id: "settings",
          label: "Settings",
          icon: <IconSettings />,
          isActive: activeId === "settings",
          onClick: () => setActiveId("settings"),
        },
      ],
    },
  ]
}

function SidebarPlayground() {
  const [position, setPosition] = React.useState<SidebarPosition>("left")
  const [variant, setVariant] = React.useState<SidebarVariant>("sidebar")
  const [collapsible, setCollapsible] =
    React.useState<SidebarCollapsible>("icon")
  const [effect, setEffect] = React.useState<SidebarEffect>("none")
  const [activeId, setActiveId] = React.useState("overview")
  const demoConfig = buildSidebarConfig(activeId, setActiveId)

  return (
    <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
      <div className="grid gap-3 md:grid-cols-2">
        <OptionRow label="Position" options={POSITIONS} value={position} onChange={setPosition} />
        <OptionRow label="Variant" options={VARIANTS} value={variant} onChange={setVariant} />
        <OptionRow label="Collapsible" options={COLLAPSIBLES} value={collapsible} onChange={setCollapsible} />
        <OptionRow label="Effect" options={EFFECTS} value={effect} onChange={setEffect} />
      </div>

      <div className="h-96 overflow-hidden rounded-(--radius-md) border border-(--border) bg-(--background)">
        <SidebarProvider position={position} onPositionChange={setPosition}>
          <Sidebar variant={variant} collapsible={collapsible} effect={effect}>
            <SidebarHeader className="flex-row items-center justify-between">
              <span className="truncate font-heading text-sm font-semibold group-data-[collapsible=icon]/sidebar:hidden">
                Hephaestus
              </span>
              <SidebarTrigger />
            </SidebarHeader>
            <SidebarContent>
              <SidebarNav config={demoConfig} />
            </SidebarContent>
            <SidebarFooter>
              <div className="flex items-center justify-between text-xs text-(--color-grey-vibrant) group-data-[collapsible=icon]/sidebar:hidden">
                <span>v0.0.1</span>
                <Badge size="xs" variant="outline">
                  Ready
                </Badge>
              </div>
            </SidebarFooter>
            <SidebarRail />
          </Sidebar>

          <SidebarInset className="p-5">
            <div className="flex items-center gap-2 border-b border-(--border) pb-3">
              <SidebarTrigger />
              <span className="text-sm font-medium">
                Active View: <code>{activeId}</code>
              </span>
            </div>
            <p className="mt-4 text-sm text-(--color-grey-vibrant)">
              Toggle the sidebar via the trigger button, edge rail, or{" "}
              <kbd className="rounded border border-(--border) px-1.5 py-0.5 text-xs">
                Ctrl+B
              </kbd>
              . Switch <code>Position</code> to test <code>top</code> and{" "}
              <code>bottom</code> horizontal bar modes.
            </p>
          </SidebarInset>
        </SidebarProvider>
      </div>
    </section>
  )
}

export default function SidebarPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <header className="space-y-1 text-start">
        <h2 className="font-heading text-2xl font-bold tracking-tight">
          Sidebar
        </h2>
        <p className="text-sm text-(--color-grey-vibrant)">
          Composable navigation shell powered by <code>SidebarProvider</code>{" "}
          (in <code>providers/</code>), supporting <code>left</code>,{" "}
          <code>right</code>, <code>top</code>, and <code>bottom</code>{" "}
          placements, icon collapse, and mobile <code>Sheet</code> drawer mode.
        </p>
      </header>

      <SidebarPlayground />

      <Separator />
    </div>
  )
}
