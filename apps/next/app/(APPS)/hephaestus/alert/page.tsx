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
  Input,
  Label,
  Separator,
  Switch,
  Textarea,
} from "@NamelessLiberty/hephaestus"
import type { PriorityColor } from "@NamelessLiberty/hephaestus"
import {
  IconBellRinging,
  IconFlame,
  IconRefresh,
  IconRocket,
  IconShieldCheck,
} from "@NamelessLiberty/hephaestus/icons"

const PRIORITIES: PriorityColor[] = ["low", "medium", "high", "ultra"]
const DURATION_PRESETS = [
  { label: "Persistent", value: undefined },
  { label: "3s", value: 3000 },
  { label: "5s", value: 5000 },
  { label: "8s", value: 8000 },
] as const

type PreviewBackgroundId = "aurora" | "chromatic" | "grid" | "dark" | "light" | "surface"
type IconChoiceId = "default" | "rocket" | "shield" | "bell" | "flame"

const PREVIEW_BACKGROUNDS: {
  id: PreviewBackgroundId
  label: string
  className: string
}[] = [
  {
    id: "aurora",
    label: "Aurora",
    className:
      "bg-[radial-gradient(circle_at_15%_20%,var(--color-primary-vibrant),transparent_45%),radial-gradient(circle_at_85%_25%,var(--color-secondary-vibrant),transparent_48%),radial-gradient(circle_at_50%_90%,var(--color-priority-high-vibrant),transparent_50%)] bg-(--background)",
  },
  {
    id: "chromatic",
    label: "Chromatic",
    className:
      "bg-[linear-gradient(120deg,#0f172a_0%,#1d4ed8_32%,#f59e0b_66%,#ec4899_100%)]",
  },
  {
    id: "grid",
    label: "Grid",
    className:
      "bg-(--background) bg-[linear-gradient(to_right,color-mix(in_srgb,var(--foreground)_8%,transparent)_1px,transparent_1px),linear-gradient(to_bottom,color-mix(in_srgb,var(--foreground)_8%,transparent)_1px,transparent_1px)] bg-[size:24px_24px]",
  },
  {
    id: "dark",
    label: "Dark",
    className:
      "bg-[#09090b] bg-[radial-gradient(circle_at_80%_20%,rgba(16,185,129,0.28),transparent_45%),radial-gradient(circle_at_20%_80%,rgba(245,158,11,0.22),transparent_45%)]",
  },
  {
    id: "light",
    label: "Light",
    className:
      "bg-[#f4f4f5] bg-[radial-gradient(circle_at_20%_20%,rgba(59,130,246,0.28),transparent_45%),radial-gradient(circle_at_85%_80%,rgba(244,63,94,0.24),transparent_45%)]",
  },
  {
    id: "surface",
    label: "Surface",
    className: "bg-(--background)",
  },
]

const ICON_CHOICES: { id: IconChoiceId; label: string; node?: React.ReactNode }[] = [
  { id: "default", label: "Priority" },
  { id: "rocket", label: "Rocket", node: <IconRocket className="size-3.5" aria-hidden="true" /> },
  { id: "shield", label: "Shield", node: <IconShieldCheck className="size-3.5" aria-hidden="true" /> },
  { id: "bell", label: "Bell", node: <IconBellRinging className="size-3.5" aria-hidden="true" /> },
  { id: "flame", label: "Flame", node: <IconFlame className="size-3.5" aria-hidden="true" /> },
]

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
  ultra: {
    title: "Ultra Priority",
    body: "Database connection pool saturated. Requests are being queued.",
  },
}

function ToggleRow({
  id,
  label,
  checked,
  onCheckedChange,
  disabled,
}: {
  id: string
  label: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  disabled?: boolean
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <Label htmlFor={id} className="text-xs font-normal text-(--foreground)">
        {label}
      </Label>
      <Switch
        id={id}
        size="s"
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
      />
    </div>
  )
}

function AlertPlayground() {
  const [priority, setPriority] = React.useState<PriorityColor>("high")
  const [background, setBackground] = React.useState<PreviewBackgroundId>("aurora")

  const [duration, setDuration] = React.useState<number | undefined>(5000)
  const [customDuration, setCustomDuration] = React.useState("5000")
  const [closable, setClosable] = React.useState(true)
  const [showProgress, setShowProgress] = React.useState(true)
  const [pauseOnHover, setPauseOnHover] = React.useState(true)

  const [showIcon, setShowIcon] = React.useState(true)
  const [iconAppearance, setIconAppearance] = React.useState<"soft" | "plain">("soft")
  const [iconChoice, setIconChoice] = React.useState<IconChoiceId>("default")

  const [showHeader, setShowHeader] = React.useState(true)
  const [headerText, setHeaderText] = React.useState("Deployment ready")
  const [showHeaderTag, setShowHeaderTag] = React.useState(true)

  const [showBody, setShowBody] = React.useState(true)
  const [bodyText, setBodyText] = React.useState(
    "Build #42 passed all checks and is ready to promote to production."
  )

  const [showControls, setShowControls] = React.useState(false)
  const [primaryAction, setPrimaryAction] = React.useState("Inspect")
  const [secondaryAction, setSecondaryAction] = React.useState("Dismiss")

  const [open, setOpen] = React.useState(true)
  const [instanceKey, setInstanceKey] = React.useState(0)
  const [closeCount, setCloseCount] = React.useState(0)

  const replayAlert = (nextDuration?: number) => {
    if (nextDuration !== undefined || duration !== undefined) {
      const resolved = nextDuration === undefined ? duration : nextDuration
      setDuration(resolved)
      if (resolved !== undefined) {
        setCustomDuration(String(resolved))
      }
    }
    setOpen(true)
    setInstanceKey((k) => k + 1)
  }

  const activeBackground =
    PREVIEW_BACKGROUNDS.find((item) => item.id === background) ?? PREVIEW_BACKGROUNDS[0]
  const activeBackgroundClass = activeBackground?.className ?? "bg-(--background)"
  const selectedIcon = ICON_CHOICES.find((item) => item.id === iconChoice)
  const hasContentColumn = showHeader || showBody || showControls
  const isTimed = duration !== undefined && duration > 0

  return (
    <section className="space-y-5 rounded-(--radius-md) border border-(--border) bg-(--surface) p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-heading text-base font-semibold text-start">Playground</h3>
        <div className="flex items-center gap-3">
          <span className="text-xs text-(--color-grey-vibrant) tabular-nums">
            onClose calls: {closeCount}
          </span>
          <Button
            size="xs"
            variant="outline"
            startIcon={<IconRefresh />}
            onClick={() => replayAlert()}
          >
            Replay
          </Button>
        </div>
      </div>

      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-(--color-grey-vibrant)">Preview Background</span>
          <ButtonGroup size="xs" variant="outline">
            {PREVIEW_BACKGROUNDS.map((bg) => (
              <Button
                key={bg.id}
                active={background === bg.id}
                onClick={() => setBackground(bg.id)}
              >
                {bg.label}
              </Button>
            ))}
          </ButtonGroup>
        </div>

        <div
          className={`flex min-h-44 items-center justify-center rounded-(--radius-md) border border-(--border) p-6 transition-[background-color] duration-200 ${activeBackgroundClass}`}
        >
          {open ? (
            <div className="w-full max-w-lg">
              <Alert
                key={instanceKey}
                priority={priority}
                duration={duration}
                closable={closable}
                showProgress={showProgress}
                pauseOnHover={pauseOnHover}
                onClose={() => {
                  setOpen(false)
                  setCloseCount((c) => c + 1)
                }}
              >
                {showIcon ? (
                  <AlertIcon appearance={iconAppearance}>
                    {selectedIcon?.node}
                  </AlertIcon>
                ) : null}

                {hasContentColumn ? (
                  <div className="min-w-0 flex-1 space-y-1">
                    {showHeader ? (
                      <AlertHeader>
                        <span>{headerText || "Untitled alert"}</span>
                        {showHeaderTag ? (
                          <span className="rounded-(--radius-sm) bg-foreground/10 px-1.5 py-0.5 text-[11px] font-medium">
                            v0.2.0
                          </span>
                        ) : null}
                      </AlertHeader>
                    ) : null}

                    {showBody ? <AlertBody>{bodyText}</AlertBody> : null}

                    {showControls && (primaryAction.trim() || secondaryAction.trim()) ? (
                      <AlertControls>
                        {primaryAction.trim() ? (
                          <Button size="xs" variant="outline" onClick={() => replayAlert()}>
                            {primaryAction}
                          </Button>
                        ) : null}
                        {secondaryAction.trim() ? (
                          <Button
                            size="xs"
                            variant="ghost"
                            onClick={() => {
                              setOpen(false)
                              setCloseCount((c) => c + 1)
                            }}
                          >
                            {secondaryAction}
                          </Button>
                        ) : null}
                      </AlertControls>
                    ) : null}
                  </div>
                ) : null}
              </Alert>
            </div>
          ) : (
            <Button
              size="s"
              variant="outline"
              effect="frost"
              startIcon={<IconRefresh />}
              onClick={() => replayAlert()}
            >
              Reopen Alert
            </Button>
          )}
        </div>
      </div>

      <Separator />

      <div className="grid gap-6 text-start lg:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-(--color-grey-vibrant)">Priority</span>
            <div className="flex flex-wrap gap-1.5">
              {PRIORITIES.map((p) => (
                <Button
                  key={p}
                  size="xs"
                  variant={priority === p ? "primary" : "outline"}
                  onClick={() => setPriority(p)}
                >
                  {p}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-medium text-(--color-grey-vibrant)">
              Duration (auto-dismiss)
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <ButtonGroup size="xs" variant="outline">
                {DURATION_PRESETS.map((preset) => (
                  <Button
                    key={preset.label}
                    active={duration === preset.value}
                    onClick={() => {
                      if (preset.value === undefined) {
                        setDuration(undefined)
                        setOpen(true)
                      } else {
                        replayAlert(preset.value)
                      }
                    }}
                  >
                    {preset.label}
                  </Button>
                ))}
              </ButtonGroup>

              <div className="flex items-center gap-1.5">
                <Input
                  size="s"
                  type="number"
                  min={500}
                  step={500}
                  value={customDuration}
                  onChange={(e) => setCustomDuration(e.target.value)}
                  className="h-7 w-24 text-xs tabular-nums"
                  aria-label="Custom duration in milliseconds"
                />
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() => {
                    const parsed = Number(customDuration)
                    if (Number.isFinite(parsed) && parsed > 0) {
                      replayAlert(parsed)
                    }
                  }}
                >
                  Apply ms
                </Button>
              </div>
            </div>
            {showControls && isTimed ? (
              <p className="text-xs text-(--color-grey-vibrant)">
                Alerts with active controls stay persistent automatically.
              </p>
            ) : null}
          </div>

          <div className="space-y-2.5 pt-1">
            <span className="text-xs font-medium text-(--color-grey-vibrant)">Behavior</span>
            <div className="space-y-2">
              <ToggleRow
                id="alert-closable"
                label="Closable button"
                checked={closable}
                onCheckedChange={setClosable}
              />
              <ToggleRow
                id="alert-progress"
                label="Bottom countdown bar"
                checked={showProgress}
                onCheckedChange={setShowProgress}
                disabled={!isTimed || showControls}
              />
              <ToggleRow
                id="alert-pause"
                label="Pause countdown on hover"
                checked={pauseOnHover}
                onCheckedChange={setPauseOnHover}
                disabled={!isTimed || showControls}
              />
            </div>
          </div>

          <Separator />

          <div className="space-y-3">
            <ToggleRow
              id="alert-icon-toggle"
              label="Show icon"
              checked={showIcon}
              onCheckedChange={setShowIcon}
            />
            {showIcon ? (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-(--color-grey-vibrant)">Appearance</span>
                  <ButtonGroup size="xs" variant="outline">
                    <Button
                      active={iconAppearance === "soft"}
                      onClick={() => setIconAppearance("soft")}
                    >
                      Soft
                    </Button>
                    <Button
                      active={iconAppearance === "plain"}
                      onClick={() => setIconAppearance("plain")}
                    >
                      Plain
                    </Button>
                  </ButtonGroup>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-(--color-grey-vibrant)">Icon</span>
                  <ButtonGroup size="xs" variant="outline">
                    {ICON_CHOICES.map((item) => (
                      <Button
                        key={item.id}
                        active={iconChoice === item.id}
                        onClick={() => setIconChoice(item.id)}
                      >
                        {item.label}
                      </Button>
                    ))}
                  </ButtonGroup>
                </div>
              </div>
            ) : null}
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-2.5">
            <ToggleRow
              id="alert-header-toggle"
              label="Show header"
              checked={showHeader}
              onCheckedChange={setShowHeader}
            />
            {showHeader ? (
              <div className="space-y-2">
                <Input
                  size="s"
                  value={headerText}
                  onChange={(e) => setHeaderText(e.target.value)}
                  placeholder="Alert header text"
                  aria-label="Alert header text"
                />
                <ToggleRow
                  id="alert-header-tag"
                  label="Include inline version tag"
                  checked={showHeaderTag}
                  onCheckedChange={setShowHeaderTag}
                />
              </div>
            ) : null}
          </div>

          <Separator />

          <div className="space-y-2.5">
            <ToggleRow
              id="alert-body-toggle"
              label="Show body"
              checked={showBody}
              onCheckedChange={setShowBody}
            />
            {showBody ? (
              <Textarea
                size="s"
                rows={3}
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                placeholder="Alert body message"
                aria-label="Alert body message"
              />
            ) : null}
          </div>

          <Separator />

          <div className="space-y-2.5">
            <ToggleRow
              id="alert-controls-toggle"
              label="Show controls"
              checked={showControls}
              onCheckedChange={setShowControls}
            />
            {showControls ? (
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="alert-primary-action" className="text-xs text-(--color-grey-vibrant)">
                    Primary action
                  </Label>
                  <Input
                    id="alert-primary-action"
                    size="s"
                    value={primaryAction}
                    onChange={(e) => setPrimaryAction(e.target.value)}
                    placeholder="Inspect"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="alert-secondary-action" className="text-xs text-(--color-grey-vibrant)">
                    Secondary action
                  </Label>
                  <Input
                    id="alert-secondary-action"
                    size="s"
                    value={secondaryAction}
                    onChange={(e) => setSecondaryAction(e.target.value)}
                    placeholder="Dismiss"
                  />
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  )
}

function AlertPriorityList() {
  return (
    <section className="space-y-3 text-start">
      <h3 className="font-heading text-lg font-semibold">All Priorities</h3>
      <div className="space-y-3 rounded-(--radius-md) border border-(--border) bg-(--surface) p-5">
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
      <div className="space-y-4 rounded-(--radius-md) border border-(--border) bg-(--surface) p-5">
        <Alert priority="high" onClose={() => undefined}>
          <AlertIcon>
            <IconRocket className="size-4" />
          </AlertIcon>
          <div className="min-w-0 flex-1 space-y-1.5">
            <AlertHeader>
              <span>Hephaestus v0.2.0</span>
              <span className="rounded-(--radius-sm) bg-foreground/10 px-1.5 py-0.5 font-mono text-[11px]">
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
              <Button size="xs" variant="outline" startIcon={<IconShieldCheck />}>
                Inspect
              </Button>
              <Button size="xs" variant="ghost">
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
        <p className="text-sm text-(--color-grey-vibrant)">
          Frosted priority-aware notification banner with a bottom countdown bar (
          <code className="font-mono">duration</code>),{" "}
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
