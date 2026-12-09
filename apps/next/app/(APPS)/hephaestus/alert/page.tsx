"use client"

import * as React from "react"
import {
  Alert,
  AlertBody,
  AlertControls,
  AlertHeader,
  AlertIcon,
  Button,
  ButtonGroup,
  Separator,
} from "@NamelessLiberty/hephaestus"
import type { AlertEffect, ButtonBorderRadius, PriorityColor } from "@NamelessLiberty/hephaestus"
import { IconRefresh, IconRocket, IconShieldCheck } from "@NamelessLiberty/hephaestus/icons"

const PRIORITIES: PriorityColor[] = ["low", "medium", "high", "higher", "ultra", "extreme"]
const RADII: ButtonBorderRadius[] = ["none", "s", "m", "l", "xl"]
const EFFECTS: AlertEffect[] = ["none", "frost", "blur"]
const DEMO_DURATION_MS = 4000
const LONG_DURATION_MS = 8000

const PRIORITY_DESCRIPTIONS: Record<PriorityColor, { title: string; body: string }> = {
  low: {
    title: "Low Priority",
    body: "Background sync completed with no issues.",
  },
  medium: {
    title: "Medium Priority",
    body: "Cache hit ratio dropped below 80% in the last 15 minutes.",
  },
  high: {
    title: "High Priority",
    body: "TLS certificate renews automatically in less than 48 hours.",
  },
  higher: {
    title: "Higher Priority",
    body: "Primary worker queue depth exceeded threshold; scaling replicas.",
  },
  ultra: {
    title: "Ultra Priority",
    body: "Database connection pool saturated. Requests are being queued.",
  },
  extreme: {
    title: "Extreme Priority",
    body: "Critical service outage detected across eu-central nodes.",
  },
}

function AlertDurationControls({
  duration,
  onPersistent,
  onTrigger,
}: {
  duration?: number
  onPersistent: () => void
  onTrigger: (ms: number) => void
}) {
  return (
    <div className="space-y-1.5">
      <span className="text-xs font-medium text-(--color-dim-pastel)">Duration (auto-dismiss)</span>
      <div className="flex flex-wrap gap-1.5">
        <Button size="xs" variant={duration === undefined ? "primary" : "outline"} onClick={onPersistent}>
          Persistent
        </Button>
        <Button size="xs" variant={duration === DEMO_DURATION_MS ? "primary" : "outline"} onClick={() => onTrigger(DEMO_DURATION_MS)}>
          4000ms
        </Button>
        <Button size="xs" variant={duration === LONG_DURATION_MS ? "primary" : "outline"} onClick={() => onTrigger(LONG_DURATION_MS)}>
          8000ms
        </Button>
      </div>
    </div>
  )
}

function AlertPlayground() {
  const [priority, setPriority] = React.useState<PriorityColor>("high")
  const [borderRadius, setBorderRadius] = React.useState<ButtonBorderRadius>("m")
  const [effect, setEffect] = React.useState<AlertEffect>("none")
  const [duration, setDuration] = React.useState<number | undefined>(undefined)
  const [open, setOpen] = React.useState(true)
  const [closeCount, setCloseCount] = React.useState(0)

  const triggerTimedAlert = (ms: number) => {
    setDuration(ms)
    setOpen(false)
    requestAnimationFrame(() => setOpen(true))
  }

  return (
    <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-heading text-base font-semibold text-start">Playground</h3>
        <span className="font-mono text-xs text-(--color-dim-pastel)">
          onClose calls: {closeCount}
        </span>
      </div>

      <div className="flex min-h-32 items-center justify-center rounded-(--radius-md) border border-(--border) bg-gradient-to-br from-[color-mix(in_srgb,var(--color-primary-vibrant)_18%,var(--background))] via-(--background) to-[color-mix(in_srgb,var(--color-secondary-vibrant)_16%,var(--background))] p-5">
        {open ? (
          <Alert
            priority={priority}
            borderRadius={borderRadius}
            effect={effect}
            duration={duration}
            onClose={() => {
              setOpen(false)
              setCloseCount((c) => c + 1)
            }}
          >
            <AlertIcon />
            <div className="min-w-0 flex-1 space-y-1">
              <AlertHeader>{PRIORITY_DESCRIPTIONS[priority].title}</AlertHeader>
              <AlertBody>{PRIORITY_DESCRIPTIONS[priority].body}</AlertBody>
            </div>
          </Alert>
        ) : (
          <Button size="s" variant="outline" startIcon={<IconRefresh />} onClick={() => setOpen(true)}>
            Reopen Alert
          </Button>
        )}
      </div>

      <div className="grid gap-4 text-start md:grid-cols-2">
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-(--color-dim-pastel)">Priority</span>
          <div className="flex flex-wrap gap-1.5">
            {PRIORITIES.map((p) => (
              <Button key={p} size="xs" variant={priority === p ? "primary" : "outline"} onClick={() => setPriority(p)}>
                {p}
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="text-xs font-medium text-(--color-dim-pastel)">Border Radius</span>
          <div>
            <ButtonGroup size="xs" variant="outline">
              {RADII.map((r) => (
                <Button key={r} active={borderRadius === r} onClick={() => setBorderRadius(r)}>
                  {r}
                </Button>
              ))}
            </ButtonGroup>
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="text-xs font-medium text-(--color-dim-pastel)">Effect</span>
          <div>
            <ButtonGroup size="xs" variant="outline">
              {EFFECTS.map((ef) => (
                <Button key={ef} active={effect === ef} onClick={() => setEffect(ef)}>
                  {ef}
                </Button>
              ))}
            </ButtonGroup>
          </div>
        </div>

        <AlertDurationControls
          duration={duration}
          onPersistent={() => {
            setDuration(undefined)
            setOpen(true)
          }}
          onTrigger={triggerTimedAlert}
        />
      </div>
    </section>
  )
}

function AlertPriorityList() {
  return (
    <section className="space-y-3 text-start">
      <h3 className="font-heading text-lg font-semibold">All Priorities</h3>
      <div className="space-y-3 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
        {PRIORITIES.map((p) => (
          <Alert key={p} priority={p}>
            <AlertIcon />
            <div className="min-w-0 flex-1 space-y-0.5">
              <AlertHeader>{PRIORITY_DESCRIPTIONS[p].title}</AlertHeader>
              <AlertBody>{PRIORITY_DESCRIPTIONS[p].body}</AlertBody>
            </div>
          </Alert>
        ))}
      </div>
    </section>
  )
}

function AlertComposableSlots() {
  return (
    <section className="space-y-3 text-start">
      <h3 className="font-heading text-lg font-semibold">
        Component Header, Body &amp; Controls
      </h3>
      <div className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
        <Alert priority="higher" onClose={() => undefined}>
          <AlertIcon>
            <IconRocket className="size-4" />
          </AlertIcon>
          <div className="min-w-0 flex-1 space-y-1.5">
            <AlertHeader>
              <span>Hephaestus v0.2.0</span>
              <span className="rounded-(--radius-sm) bg-black/20 px-1.5 py-0.5 font-mono text-[11px]">
                RELEASE
              </span>
            </AlertHeader>
            <AlertBody>
              <p>
                Supports custom React components inside both{" "}
                <code className="font-mono">AlertHeader</code> and{" "}
                <code className="font-mono">AlertBody</code>, with{" "}
                <code className="font-mono">AlertControls</code> placed under the content.
              </p>
            </AlertBody>
            <AlertControls>
              <Button size="xs" variant="outline" className="border-white/30 text-white hover:bg-black/15" startIcon={<IconShieldCheck />}>
                Inspect
              </Button>
              <Button size="xs" variant="ghost" className="text-white hover:bg-black/15">
                Changelog
              </Button>
            </AlertControls>
          </div>
        </Alert>
      </div>
    </section>
  )
}

export default function AlertShowcasePage() {
  return (
    <div className="space-y-8">
      <header className="space-y-1 text-start">
        <h2 className="font-heading text-2xl font-semibold">Alert</h2>
        <p className="text-sm text-(--color-dim-pastel)">
          Priority-aware notification banner with timed auto-dismiss (<code className="font-mono">duration</code>),{" "}
          <code className="font-mono">onClose</code>, and composable{" "}
          <code className="font-mono">AlertIcon</code>, <code className="font-mono">AlertHeader</code>,{" "}
          <code className="font-mono">AlertBody</code>, and <code className="font-mono">AlertControls</code>.
        </p>
      </header>

      <AlertPlayground />
      <Separator />
      <AlertPriorityList />
      <AlertComposableSlots />
    </div>
  )
}
