"use client"

import * as React from "react"
import { Button, ButtonGroup, Separator, Skeleton } from "@NamelessLiberty/hephaestus"
import type { SkeletonAnimation, SkeletonBorderRadius } from "@NamelessLiberty/hephaestus"

const ANIMATIONS: SkeletonAnimation[] = ["pulse", "shimmer", "static"]
const RADII: SkeletonBorderRadius[] = ["none", "s", "m", "l", "xl", "full"]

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

function SkeletonPlayground() {
  const [animation, setAnimation] = React.useState<SkeletonAnimation>("pulse")
  const [borderRadius, setBorderRadius] = React.useState<SkeletonBorderRadius>("m")

  return (
    <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
      <h3 className="font-heading text-base font-semibold text-start">Playground</h3>

      <div className="flex min-h-32 items-center justify-center rounded-(--radius-md) border border-(--border) bg-(--background) p-6">
        <div className="flex w-full max-w-sm items-center gap-4">
          <Skeleton
            animation={animation}
            borderRadius="full"
            className="size-12 shrink-0"
          />
          <div className="flex-1 space-y-2">
            <Skeleton
              animation={animation}
              borderRadius={borderRadius}
              className="h-4 w-3/4"
            />
            <Skeleton
              animation={animation}
              borderRadius={borderRadius}
              className="h-3 w-1/2"
            />
          </div>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <OptionRow
          label="Animation"
          options={ANIMATIONS}
          value={animation}
          onChange={setAnimation}
        />
        <OptionRow
          label="Border Radius"
          options={RADII}
          value={borderRadius}
          onChange={setBorderRadius}
        />
      </div>
    </section>
  )
}

export default function SkeletonShowcasePage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="font-heading text-2xl font-bold text-start">Skeleton</h2>
        <p className="text-sm text-(--color-dim-pastel)">
          Placeholder loading blocks for text lines, avatars, and cards.
        </p>
      </header>

      <SkeletonPlayground />

      <Separator />

      <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
        <h3 className="font-heading text-base font-semibold text-start">Card Placeholder</h3>
        <div className="max-w-sm space-y-3 rounded-(--radius-md) border border-(--border) bg-(--background) p-4">
          <Skeleton className="h-32 w-full" borderRadius="s" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-4/5" />
        </div>
      </section>
    </div>
  )
}
