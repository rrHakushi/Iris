"use client"

import * as React from "react"
import { Button, ButtonGroup, Separator, Skeleton } from "@NamelessLiberty/hephaestus"
import type { SkeletonAnimation } from "@NamelessLiberty/hephaestus"

const ANIMATIONS: SkeletonAnimation[] = ["pulse", "shimmer", "static"]

function OptionRow<T extends string>({ label, options, value, onChange }: { label: string; options: T[]; value: T; onChange: (next: T) => void }) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium text-(--color-grey-vibrant)">{label}</p>
      <ButtonGroup size="xs" attached className="flex-wrap">
        {options.map((opt) => (
          <Button key={opt} variant={value === opt ? "primary" : "outline"} onClick={() => onChange(opt)}>
            {opt}
          </Button>
        ))}
      </ButtonGroup>
    </div>
  )
}

function SkeletonPlayground() {
  const [animation, setAnimation] = React.useState<SkeletonAnimation>("pulse")

  return (
    <section className="space-y-4 p-5 rounded-(--radius-lg) border border-(--border) bg-(--surface)">
      <h3 className="text-base font-semibold text-start font-heading">Playground</h3>

      <div className="min-h-32 p-6 flex items-center justify-center rounded-(--radius-md) border border-(--border) bg-(--background)">
        <div className="max-w-sm gap-4 flex w-full items-center">
          <Skeleton animation={animation} className="size-12 shrink-0 rounded-full" />
          <div className="space-y-2 flex-1">
            <Skeleton animation={animation} className="h-4 w-3/4" />
            <Skeleton animation={animation} className="h-3 w-1/2" />
          </div>
        </div>
      </div>

      <div className="gap-3 md:grid-cols-2 grid">
        <OptionRow label="Animation" options={ANIMATIONS} value={animation} onChange={setAnimation} />
      </div>
    </section>
  )
}

export default function SkeletonShowcasePage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="text-2xl font-bold text-start font-heading">Skeleton</h2>
        <p className="text-sm text-(--color-grey-vibrant)">Placeholder loading blocks for text lines, avatars, and cards.</p>
      </header>

      <SkeletonPlayground />

      <Separator />

      <section className="space-y-4 p-5 rounded-(--radius-lg) border border-(--border) bg-(--surface)">
        <h3 className="text-base font-semibold text-start font-heading">Card Placeholder</h3>
        <div className="max-w-sm space-y-3 p-4 rounded-(--radius-md) border border-(--border) bg-(--background)">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-4/5" />
        </div>
      </section>
    </div>
  )
}
