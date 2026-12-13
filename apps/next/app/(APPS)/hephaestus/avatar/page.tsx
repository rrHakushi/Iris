"use client"

import * as React from "react"
import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarFrame,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
  AvatarOverlay,
  Button,
  ButtonGroup,
  Input,
  Label,
  Separator,
  Switch,
} from "@NamelessLiberty/hephaestus"
import type {
  AvatarBadgePosition,
  AvatarBadgeStatus,
  AvatarSize,
} from "@NamelessLiberty/hephaestus"
import { IconPencil, IconUpload, IconUser } from "@NamelessLiberty/hephaestus/icons"

const SIZES: AvatarSize[] = ["xs", "s", "m", "l", "xl"]
const STATUSES: AvatarBadgeStatus[] = ["online", "away", "busy", "offline"]
const POSITIONS: AvatarBadgePosition[] = [
  "bottom-end",
  "top-end",
  "bottom-start",
  "top-start",
]

type PreviewBackgroundId = "aurora" | "chromatic" | "grid" | "dark" | "light" | "surface"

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

const DEFAULT_AVATAR_URL = "https://avatars.githubusercontent.com/u/1?v=4"

type OverlayIconId = "default" | "pencil" | "upload"
type FramePresetId = "none" | "neon" | "gold" | "custom"

const OVERLAY_ICONS: { id: OverlayIconId; label: string; node?: React.ReactNode }[] = [
  { id: "default", label: "Camera" },
  { id: "pencil", label: "Pencil", node: <IconPencil aria-hidden="true" /> },
  { id: "upload", label: "Upload", node: <IconUpload aria-hidden="true" /> },
]

const FRAME_PRESETS: { id: FramePresetId; label: string }[] = [
  { id: "none", label: "None" },
  { id: "neon", label: "Neon" },
  { id: "gold", label: "Gold" },
  { id: "custom", label: "URL" },
]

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

function AvatarPlayground() {
  const [background, setBackground] = React.useState<PreviewBackgroundId>("surface")
  const [size, setSize] = React.useState<AvatarSize>("xl")

  const [showImage, setShowImage] = React.useState(true)
  const [brokenSrc, setBrokenSrc] = React.useState(false)
  const [imageUrl, setImageUrl] = React.useState(DEFAULT_AVATAR_URL)
  const [fallbackText, setFallbackText] = React.useState("NL")

  const [showBadge, setShowBadge] = React.useState(true)
  const [status, setStatus] = React.useState<AvatarBadgeStatus>("online")
  const [position, setPosition] = React.useState<AvatarBadgePosition>("bottom-end")

  const [showOverlay, setShowOverlay] = React.useState(true)
  const [overlayIcon, setOverlayIcon] = React.useState<OverlayIconId>("default")
  const [framePreset, setFramePreset] = React.useState<FramePresetId>("none")
  const [customFrameUrl, setCustomFrameUrl] = React.useState("")

  const activeBackground =
    PREVIEW_BACKGROUNDS.find((item) => item.id === background) ?? PREVIEW_BACKGROUNDS[0]
  const activeBackgroundClass = activeBackground?.className ?? "bg-(--background)"
  const activeOverlayIcon = OVERLAY_ICONS.find((item) => item.id === overlayIcon)

  return (
    <section className="space-y-5 rounded-(--radius-md) border border-(--border) bg-(--surface) p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-heading text-base font-semibold text-start">Playground</h3>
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
        className={`flex min-h-40 items-center justify-center rounded-(--radius-md) border border-(--border) p-6 transition-[background-color] duration-200 ${activeBackgroundClass}`}
      >
        <Avatar size={size}>
          {showImage ? (
            <AvatarImage
              src={brokenSrc ? "/nonexistent-avatar.png" : imageUrl}
              alt="Workspace Owner"
            />
          ) : null}
          <AvatarFallback>{fallbackText || "NL"}</AvatarFallback>
          {showBadge ? <AvatarBadge status={status} position={position} /> : null}
          {framePreset === "neon" ? (
            <AvatarFrame>
              <svg viewBox="0 0 100 100" fill="none" className="size-full">
                <rect
                  x="6"
                  y="6"
                  width="88"
                  height="88"
                  rx="22"
                  stroke="url(#hephaestus-neon-frame)"
                  strokeWidth="3.5"
                />
                <defs>
                  <linearGradient id="hephaestus-neon-frame" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
                    <stop stopColor="var(--color-primary-vibrant)" />
                    <stop offset="1" stopColor="var(--color-secondary-vibrant)" />
                  </linearGradient>
                </defs>
              </svg>
            </AvatarFrame>
          ) : framePreset === "gold" ? (
            <AvatarFrame>
              <svg viewBox="0 0 100 100" fill="none" className="size-full">
                <rect
                  x="6"
                  y="6"
                  width="88"
                  height="88"
                  rx="22"
                  stroke="var(--color-amber-vibrant)"
                  strokeWidth="3.5"
                />
                <circle cx="50" cy="6" r="3.5" fill="var(--color-yellow-vibrant)" />
              </svg>
            </AvatarFrame>
          ) : framePreset === "custom" && customFrameUrl.trim() ? (
            <AvatarFrame src={customFrameUrl.trim()} />
          ) : null}
          {showOverlay ? (
            <AvatarOverlay>{activeOverlayIcon?.node}</AvatarOverlay>
          ) : null}
        </Avatar>
      </div>

      <Separator />

      <div className="grid gap-6 text-start lg:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-(--color-grey-vibrant)">Size</span>
            <div>
              <ButtonGroup size="xs" variant="outline">
                {SIZES.map((s) => (
                  <Button key={s} active={size === s} onClick={() => setSize(s)}>
                    {s}
                  </Button>
                ))}
              </ButtonGroup>
            </div>
          </div>

          <Separator />

          <div className="space-y-2.5">
            <ToggleRow
              id="avatar-show-badge"
              label="Show status badge"
              checked={showBadge}
              onCheckedChange={setShowBadge}
            />
            {showBadge ? (
              <div className="space-y-2.5 pt-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-(--color-grey-vibrant)">Status</span>
                  <ButtonGroup size="xs" variant="outline">
                    {STATUSES.map((st) => (
                      <Button key={st} active={status === st} onClick={() => setStatus(st)}>
                        {st}
                      </Button>
                    ))}
                  </ButtonGroup>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-(--color-grey-vibrant)">Position</span>
                  <ButtonGroup size="xs" variant="outline">
                    {POSITIONS.map((pos) => (
                      <Button
                        key={pos}
                        active={position === pos}
                        onClick={() => setPosition(pos)}
                      >
                        {pos}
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
              id="avatar-show-image"
              label="Show image"
              checked={showImage}
              onCheckedChange={setShowImage}
            />
            {showImage ? (
              <div className="space-y-2">
                <Input
                  size="s"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="Avatar image URL"
                  aria-label="Avatar image URL"
                  disabled={brokenSrc}
                />
                <ToggleRow
                  id="avatar-broken-src"
                  label="Simulate broken image (shows fallback)"
                  checked={brokenSrc}
                  onCheckedChange={setBrokenSrc}
                />
              </div>
            ) : null}
          </div>

          <div className="space-y-1">
            <Label htmlFor="avatar-fallback-text" className="text-xs text-(--color-grey-vibrant)">
              Fallback initials
            </Label>
            <Input
              id="avatar-fallback-text"
              size="s"
              maxLength={4}
              value={fallbackText}
              onChange={(e) => setFallbackText(e.target.value)}
              placeholder="NL"
            />
          </div>

          <Separator />

          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-(--color-grey-vibrant)">Frame</span>
              <ButtonGroup size="xs" variant="outline">
                {FRAME_PRESETS.map((preset) => (
                  <Button
                    key={preset.id}
                    active={framePreset === preset.id}
                    onClick={() => setFramePreset(preset.id)}
                  >
                    {preset.label}
                  </Button>
                ))}
              </ButtonGroup>
            </div>
            {framePreset === "custom" ? (
              <Input
                size="s"
                value={customFrameUrl}
                onChange={(e) => setCustomFrameUrl(e.target.value)}
                placeholder="https://... or /frames/..."
                aria-label="Custom frame image URL"
              />
            ) : null}
          </div>

          <Separator />

          <div className="space-y-2.5">
            <ToggleRow
              id="avatar-show-overlay"
              label="Show frosted hover overlay"
              checked={showOverlay}
              onCheckedChange={setShowOverlay}
            />
            {showOverlay ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-(--color-grey-vibrant)">Overlay icon</span>
                <ButtonGroup size="xs" variant="outline">
                  {OVERLAY_ICONS.map((icon) => (
                    <Button
                      key={icon.id}
                      active={overlayIcon === icon.id}
                      onClick={() => setOverlayIcon(icon.id)}
                    >
                      {icon.label}
                    </Button>
                  ))}
                </ButtonGroup>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  )
}

export default function AvatarShowcasePage() {
  return (
    <div className="space-y-8">
      <header className="space-y-1 text-start">
        <h2 className="font-heading text-2xl font-semibold">Avatar</h2>
        <p className="text-sm text-(--color-grey-vibrant)">
          User and entity avatars with image loading fallback, distinct status badges, hover overlays, and overlapping groups.
        </p>
      </header>

      <AvatarPlayground />

      <Separator />

      <section className="space-y-4 rounded-(--radius-md) border border-(--border) bg-(--surface) p-5">
        <h3 className="font-heading text-base font-semibold text-start">Status Badges</h3>
        <div className="flex flex-wrap items-center gap-6">
          {STATUSES.map((st) => (
            <div key={st} className="flex items-center gap-2.5">
              <Avatar size="l">
                <AvatarImage src={DEFAULT_AVATAR_URL} alt={st} />
                <AvatarFallback>{st.slice(0, 2).toUpperCase()}</AvatarFallback>
                <AvatarBadge status={st} />
              </Avatar>
              <span className="text-xs font-medium capitalize text-(--foreground)">{st}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4 rounded-(--radius-md) border border-(--border) bg-(--surface) p-5">
        <h3 className="font-heading text-base font-semibold text-start">Avatar Group</h3>
        <div className="flex flex-wrap items-center gap-6">
          <AvatarGroup>
            <Avatar size="m">
              <AvatarImage src="https://avatars.githubusercontent.com/u/1?v=4" alt="User 1" />
              <AvatarFallback>U1</AvatarFallback>
            </Avatar>
            <Avatar size="m">
              <AvatarImage src="https://avatars.githubusercontent.com/u/2?v=4" alt="User 2" />
              <AvatarFallback>U2</AvatarFallback>
            </Avatar>
            <Avatar size="m">
              <AvatarFallback>
                <IconUser className="size-4" />
              </AvatarFallback>
            </Avatar>
            <AvatarGroupCount size="m">+4</AvatarGroupCount>
          </AvatarGroup>
        </div>
      </section>
    </div>
  )
}
