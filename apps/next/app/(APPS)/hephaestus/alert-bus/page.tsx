"use client"

import * as React from "react"
import {
  AlertBus,
  AlertBusProvider,
  Button,
  ButtonGroup,
  Separator,
  useAlertBus,
} from "@NamelessLiberty/hephaestus"
import type { AlertBusPosition, PriorityColor } from "@NamelessLiberty/hephaestus"
import { IconPlus, IconTrash } from "@NamelessLiberty/hephaestus/icons"

const POSITIONS: AlertBusPosition[] = [
  "top-left",
  "top-center",
  "top-right",
  "middle-left",
  "middle-center",
  "middle-right",
  "bottom-left",
  "bottom-center",
  "bottom-right",
]

const PRIORITIES: PriorityColor[] = ["low", "medium", "high", "higher", "ultra", "extreme"]

function AlertBusDemoContent() {
  const { alerts, addAlert, clearAlerts } = useAlertBus()
  const [position, setPosition] = React.useState<AlertBusPosition>("top-right")
  const [contained, setContained] = React.useState(true)
  const counterRef = React.useRef(0)

  const pushPriorityAlert = (priority: PriorityColor) => {
    const index = ++counterRef.current
    addAlert({
      priority,
      header: `${priority.toUpperCase()} #${index}`,
      body: `Queued #${index} at priority "${priority}".`,
    })
  }

  return (
    <div className="space-y-6">
      <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-heading text-base font-semibold text-start">
            Queue &amp; Position Playground
          </h3>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-(--color-dim-pastel)">
              Active: {alerts.length}
            </span>
            <Button size="xs" variant="outline" startIcon={<IconTrash />} onClick={clearAlerts}>
              Clear All
            </Button>
          </div>
        </div>

        <div className="relative min-h-96 overflow-hidden rounded-(--radius-md) border border-(--border) bg-(--background) p-4">
          <p className="text-center font-mono text-xs text-(--color-dim-pastel)">
            {contained ? `Contained preview (${position})` : `Fixed viewport mode (${position})`}
          </p>
          <AlertBus position={position} contained={contained} />
        </div>

        <div className="grid gap-4 text-start md:grid-cols-2">
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-(--color-dim-pastel)">
              Push Alert (Sorted by Priority, FIFO on Ties)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {PRIORITIES.map((p) => (
                <Button
                  key={p}
                  size="xs"
                  variant="outline"
                  startIcon={<IconPlus />}
                  onClick={() => pushPriorityAlert(p)}
                >
                  {p}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-(--color-dim-pastel)">Mode</span>
            <div>
              <ButtonGroup size="xs" variant="outline">
                <Button active={contained} onClick={() => setContained(true)}>
                  Contained
                </Button>
                <Button active={!contained} onClick={() => setContained(false)}>
                  Viewport Fixed
                </Button>
              </ButtonGroup>
            </div>
          </div>
        </div>

        <div className="space-y-1.5 text-start">
          <span className="text-xs font-medium text-(--color-dim-pastel)">
            Position (3 × 3 Grid)
          </span>
          <div className="grid max-w-md grid-cols-3 gap-1.5">
            {POSITIONS.map((pos) => (
              <Button
                key={pos}
                size="xs"
                variant={position === pos ? "primary" : "outline"}
                onClick={() => setPosition(pos)}
              >
                {pos}
              </Button>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}

export default function AlertBusShowcasePage() {
  return (
    <div className="space-y-8">
      <header className="space-y-1 text-start">
        <h2 className="font-heading text-2xl font-semibold">Alert Bus</h2>
        <p className="text-sm text-(--color-dim-pastel)">
          Collects alerts, sorts by priority (higher on top) with FIFO ordering for equal
          priorities, and anchors across 9 viewport positions.
        </p>
      </header>

      <Separator />

      <AlertBusProvider>
        <AlertBusDemoContent />
      </AlertBusProvider>
    </div>
  )
}
