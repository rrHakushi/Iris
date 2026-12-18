"use client"

import * as React from "react"
import { AlertBus, AlertBusProvider, Button, ButtonGroup, Separator, useAlertBus } from "@NamelessLiberty/hephaestus"
import type { AlertBusPosition, PriorityColor } from "@NamelessLiberty/hephaestus"
import { IconPlus, IconTrash } from "@NamelessLiberty/hephaestus/icons"

const POSITIONS: AlertBusPosition[] = ["top-left", "top-center", "top-right", "middle-left", "middle-center", "middle-right", "bottom-left", "bottom-center", "bottom-right"]

const PRIORITIES: PriorityColor[] = ["low", "medium", "high", "ultra"]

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
      <section className="space-y-4 p-5 rounded-(--radius-lg) border border-(--border) bg-(--surface)">
        <div className="gap-2 flex flex-wrap items-center justify-between">
          <h3 className="text-base font-semibold text-start font-heading">Queue &amp; Position Playground</h3>
          <div className="gap-2 flex items-center">
            <span className="text-xs font-mono text-(--color-grey-vibrant)">Active: {alerts.length}</span>
            <Button size="xs" variant="outline" startIcon={<IconTrash />} onClick={clearAlerts}>
              Clear All
            </Button>
          </div>
        </div>

        <div className="min-h-96 p-4 relative overflow-hidden rounded-(--radius-md) border border-(--border) bg-(--background)">
          <p className="text-xs text-center font-mono text-(--color-grey-vibrant)">{contained ? `Contained preview (${position})` : `Fixed viewport mode (${position})`}</p>
          <AlertBus position={position} contained={contained} />
        </div>

        <div className="gap-4 md:grid-cols-2 grid text-start">
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-(--color-grey-vibrant)">Push Alert (Sorted by Priority, FIFO on Ties)</span>
            <div className="gap-1.5 flex flex-wrap">
              {PRIORITIES.map((p) => (
                <Button key={p} size="xs" variant="outline" startIcon={<IconPlus />} onClick={() => pushPriorityAlert(p)}>
                  {p}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-(--color-grey-vibrant)">Mode</span>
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
          <span className="text-xs font-medium text-(--color-grey-vibrant)">Position (3 × 3 Grid)</span>
          <div className="max-w-md gap-1.5 grid grid-cols-3">
            {POSITIONS.map((pos) => (
              <Button key={pos} size="xs" variant={position === pos ? "primary" : "outline"} onClick={() => setPosition(pos)}>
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
        <h2 className="text-2xl font-semibold font-heading">Alert Bus</h2>
        <p className="text-sm text-(--color-grey-vibrant)">Collects alerts, sorts by priority (higher on top) with FIFO ordering for equal priorities, and anchors across 9 viewport positions.</p>
      </header>

      <Separator />

      <AlertBusProvider>
        <AlertBusDemoContent />
      </AlertBusProvider>
    </div>
  )
}
