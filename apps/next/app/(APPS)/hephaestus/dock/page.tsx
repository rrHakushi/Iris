"use client"

import * as React from "react"
import {
  Avatar,
  AvatarFallback,
  Button,
  ButtonGroup,
  Dock,
  Separator,
} from "@NamelessLiberty/hephaestus"
import type { DockEffect, DockItemData } from "@NamelessLiberty/hephaestus"
import {
  IconCompass,
  IconFolder,
  IconHome,
  IconLayoutGrid,
  IconSearch,
  IconSettings,
  IconSparkles,
} from "@NamelessLiberty/hephaestus/icons"

const EFFECTS: DockEffect[] = ["frost", "blur", "none"]
const MIN_VISIBLE = 3
const DEFAULT_VISIBLE = 4
const MAX_VISIBLE = 5
const DEMO_BADGE_TRENDING = 12
const DEMO_BADGE_LIBRARY = 3
const MAX_VISIBLE_OPTIONS = [MIN_VISIBLE, DEFAULT_VISIBLE, MAX_VISIBLE]

function buildDockItems(
  activeId: string,
  setActiveId: (id: string) => void
): DockItemData[] {
  return [
    {
      id: "home",
      label: "Home",
      icon: <IconHome />,
      isActive: activeId === "home",
      onClick: () => setActiveId("home"),
    },
    {
      id: "explore",
      label: "Explore",
      icon: <IconCompass />,
      isActive: activeId === "explore",
      onClick: () => setActiveId("explore"),
      children: [
        {
          id: "trending",
          label: "Trending",
          icon: <IconSparkles />,
          badge: DEMO_BADGE_TRENDING,
          onClick: () => setActiveId("explore"),
        },
        {
          id: "search",
          label: "Search",
          icon: <IconSearch />,
          onClick: () => setActiveId("explore"),
        },
      ],
    },
    {
      id: "library",
      label: "Library",
      icon: <IconFolder />,
      badge: DEMO_BADGE_LIBRARY,
      isActive: activeId === "library",
      onClick: () => setActiveId("library"),
    },
    {
      id: "settings",
      label: "Settings",
      icon: <IconSettings />,
      isActive: activeId === "settings",
      onClick: () => setActiveId("settings"),
    },
    {
      id: "extra-1",
      label: "Collections",
      icon: <IconLayoutGrid />,
      isActive: activeId === "extra-1",
      onClick: () => setActiveId("extra-1"),
    },
  ]
}

function DockPlayground() {
  const [activeId, setActiveId] = React.useState("home")
  const [effect, setEffect] = React.useState<DockEffect>("frost")
  const [maxVisible, setMaxVisible] = React.useState(DEFAULT_VISIBLE)
  const items = buildDockItems(activeId, setActiveId)

  return (
    <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
      <h3 className="font-heading text-base font-semibold text-start">
        Playground
      </h3>

      <div className="flex min-h-40 items-center justify-center rounded-(--radius-md) border border-(--border) bg-gradient-to-br from-[color-mix(in_srgb,var(--color-primary-vibrant)_20%,var(--background))] via-(--background) to-[color-mix(in_srgb,var(--color-secondary-vibrant)_18%,var(--background))] p-6">
        <Dock
          items={items}
          effect={effect}
          maxVisible={maxVisible}
          isPreview
          leading={
            <Button
              variant="ghost"
              size="s"
              iconOnly
              borderRadius="xl"
              className="rounded-full"
              aria-label="App launcher"
            >
              <IconLayoutGrid />
            </Button>
          }
          trailing={
            <Avatar size="s" className="ms-1">
              <AvatarFallback>NL</AvatarFallback>
            </Avatar>
          }
        />
      </div>

      <div className="flex flex-wrap gap-6">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-(--color-dim-pastel)">Effect</p>
          <ButtonGroup size="xs" attached>
            {EFFECTS.map((opt) => (
              <Button
                key={opt}
                variant={effect === opt ? "primary" : "outline"}
                onClick={() => setEffect(opt)}
              >
                {opt}
              </Button>
            ))}
          </ButtonGroup>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-medium text-(--color-dim-pastel)">
            Max Visible
          </p>
          <ButtonGroup size="xs" attached>
            {MAX_VISIBLE_OPTIONS.map((count) => (
              <Button
                key={count}
                variant={maxVisible === count ? "primary" : "outline"}
                onClick={() => setMaxVisible(count)}
              >
                {count}
              </Button>
            ))}
          </ButtonGroup>
        </div>
      </div>
    </section>
  )
}

export default function DockPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <header className="space-y-1 text-start">
        <h2 className="font-heading text-2xl font-bold tracking-tight">Dock</h2>
        <p className="text-sm text-(--color-dim-pastel)">
          Floating navigation dock with glass effects, active indicators,
          long-press sub-menus (hold Explore), and automatic overflow menu.
        </p>
      </header>

      <DockPlayground />

      <Separator />
    </div>
  )
}
