"use client"

import * as React from "react"
import {
  Badge,
  Button,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Separator,
} from "@NamelessLiberty/hephaestus"
import { IconChevronsDown } from "@NamelessLiberty/hephaestus/icons"

export default function CollapsiblePage() {
  const [open, setOpen] = React.useState(true)

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <header className="space-y-1 text-start">
        <h2 className="font-heading text-2xl font-bold tracking-tight">
          Collapsible
        </h2>
        <p className="text-sm text-(--color-grey-vibrant)">
          Expandable disclosure panel composed from <code>Collapsible</code>,{" "}
          <code>CollapsibleTrigger</code>, and <code>CollapsibleContent</code>.
        </p>
      </header>

      <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
        <div className="flex items-center justify-between">
          <h3 className="font-heading text-base font-semibold text-start">
            Controlled Example
          </h3>
          <Button
            size="xs"
            variant="outline"
            onClick={() => setOpen((prev) => !prev)}
          >
            {open ? "Collapse" : "Expand"} externally
          </Button>
        </div>

        <Collapsible
          open={open}
          onOpenChange={setOpen}
          className="w-full max-w-md space-y-2"
        >
          <div className="flex items-center justify-between gap-3 rounded-(--radius-md) border border-(--border) bg-(--background) px-4 py-2.5">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">@NamelessLiberty/hephaestus</span>
              <Badge size="xs" variant="outline">
                3 files
              </Badge>
            </div>
            <CollapsibleTrigger className="inline-flex size-7 items-center justify-center rounded-(--radius-sm) text-(--color-grey-vibrant) hover:bg-(--accent) hover:text-(--foreground)">
              <IconChevronsDown
                className={`size-4 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
              />
              <span className="sr-only">Toggle packages</span>
            </CollapsibleTrigger>
          </div>

          <div className="rounded-(--radius-md) border border-(--border) bg-(--background) px-4 py-2.5 text-sm">
            packages/hephaestus/src/components/collapsible.tsx
          </div>

          <CollapsibleContent>
            <div className="space-y-2">
              <div className="rounded-(--radius-md) border border-(--border) bg-(--background) px-4 py-2.5 text-sm">
                packages/hephaestus/src/components/collapsible-trigger.tsx
              </div>
              <div className="rounded-(--radius-md) border border-(--border) bg-(--background) px-4 py-2.5 text-sm">
                packages/hephaestus/src/components/collapsible-content.tsx
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>
      </section>

      <Separator />

      <section className="space-y-3 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
        <h3 className="font-heading text-base font-semibold text-start">
          Disabled State
        </h3>
        <Collapsible disabled className="w-full max-w-md space-y-2">
          <CollapsibleTrigger className="flex w-full items-center justify-between rounded-(--radius-md) border border-(--border) bg-(--background) px-4 py-2.5 text-sm font-medium">
            <span>Locked section</span>
            <IconChevronsDown className="size-4" />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <p className="px-4 py-2 text-xs text-(--color-grey-vibrant)">
              This content cannot be expanded while disabled.
            </p>
          </CollapsibleContent>
        </Collapsible>
      </section>
    </div>
  )
}
