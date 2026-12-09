"use client"

import * as React from "react"
import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
  AvatarOverlay,
  Button,
  ButtonGroup,
  Separator,
} from "@NamelessLiberty/hephaestus"
import type {
  AvatarBadgeStatus,
  AvatarBorderRadius,
  AvatarSize,
} from "@NamelessLiberty/hephaestus"
import { IconCamera, IconUser } from "@NamelessLiberty/hephaestus/icons"

const SIZES: AvatarSize[] = ["xs", "s", "m", "l", "xl"]
const RADII: AvatarBorderRadius[] = ["none", "s", "m", "l", "xl", "full"]
const STATUSES: AvatarBadgeStatus[] = ["online", "away", "busy", "offline", "primary"]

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

function AvatarPlayground() {
  const [size, setSize] = React.useState<AvatarSize>("l")
  const [borderRadius, setBorderRadius] = React.useState<AvatarBorderRadius>("full")
  const [status, setStatus] = React.useState<AvatarBadgeStatus>("online")
  const [brokenSrc, setBrokenSrc] = React.useState(false)

  return (
    <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
      <h3 className="font-heading text-base font-semibold text-start">Playground</h3>

      <div className="flex min-h-32 items-center justify-center rounded-(--radius-md) border border-(--border) bg-(--background) p-6">
        <Avatar size={size} borderRadius={borderRadius}>
          <AvatarImage
            src={
              brokenSrc
                ? "/nonexistent-avatar.png"
                : "https://avatars.githubusercontent.com/u/1?v=4"
            }
            alt="Workspace Owner"
          />
          <AvatarFallback>NL</AvatarFallback>
          <AvatarBadge status={status} />
          <AvatarOverlay blur>
            <IconCamera />
          </AvatarOverlay>
        </Avatar>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <OptionRow label="Size" options={SIZES} value={size} onChange={setSize} />
        <OptionRow
          label="Border Radius"
          options={RADII}
          value={borderRadius}
          onChange={setBorderRadius}
        />
        <OptionRow label="Badge Status" options={STATUSES} value={status} onChange={setStatus} />
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-(--color-dim-pastel)">Image State</p>
          <Button
            size="xs"
            variant={brokenSrc ? "destructive" : "outline"}
            onClick={() => setBrokenSrc((prev) => !prev)}
          >
            {brokenSrc ? "Showing Fallback" : "Simulate Broken Image"}
          </Button>
        </div>
      </div>
    </section>
  )
}

export default function AvatarShowcasePage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="font-heading text-2xl font-bold text-start">Avatar</h2>
        <p className="text-sm text-(--color-dim-pastel)">
          User and entity avatars with image loading fallback, status badges, hover overlays, and overlapping groups.
        </p>
      </header>

      <AvatarPlayground />

      <Separator />

      <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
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
