"use client"

import * as React from "react"
import { Badge, Button, Collapsible, CollapsibleContent, CollapsibleTrigger, Separator } from "@NamelessLiberty/hephaestus"
import { IconChevronsDown } from "@NamelessLiberty/hephaestus/icons"

export default function CollapsiblePage() {
  const [open, setOpen] = React.useState(true)

  return (
    <div className="max-w-4xl space-y-6 p-6 mx-auto">
      <header className="space-y-1 text-start">
        <h2 className="text-2xl font-bold tracking-tight font-heading">Collapsible</h2>
        <p className="text-sm text-(--color-grey-vibrant)">
          Expandable disclosure panel composed from <code>Collapsible</code>, <code>CollapsibleTrigger</code>, and <code>CollapsibleContent</code>.
        </p>
      </header>

      <section className="space-y-4 p-5 rounded-(--radius-lg) border border-(--border) bg-(--surface)">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-start font-heading">Controlled Example</h3>
          <Button size="xs" variant="outline" onClick={() => setOpen((prev) => !prev)}>
            {open ? "Collapse" : "Expand"} externally
          </Button>
        </div>

        <Collapsible open={open} onOpenChange={setOpen} className="max-w-md space-y-2 w-full">
          <div className="gap-3 px-4 py-2.5 flex items-center justify-between rounded-(--radius-md) border border-(--border) bg-(--background)">
            <div className="gap-2 flex items-center">
              <span className="text-sm font-medium">@NamelessLiberty/hephaestus</span>
              <Badge size="xs" variant="outline">
                3 files
              </Badge>
            </div>
            <CollapsibleTrigger className="size-7 inline-flex items-center justify-center rounded-(--radius-sm) text-(--color-grey-vibrant) hover:bg-(--accent) hover:text-(--foreground)">
              <IconChevronsDown className={`size-4 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
              <span className="sr-only">Toggle packages</span>
            </CollapsibleTrigger>
          </div>

          <div className="px-4 py-2.5 text-sm rounded-(--radius-md) border border-(--border) bg-(--background)">packages/hephaestus/src/components/collapsible.tsx</div>

          <CollapsibleContent>
            <div className="space-y-2">
              <div className="px-4 py-2.5 text-sm rounded-(--radius-md) border border-(--border) bg-(--background)">packages/hephaestus/src/components/collapsible-trigger.tsx</div>
              <div className="px-4 py-2.5 text-sm rounded-(--radius-md) border border-(--border) bg-(--background)">packages/hephaestus/src/components/collapsible-content.tsx</div>
            </div>
          </CollapsibleContent>
        </Collapsible>
      </section>

      <Separator />

      <section className="space-y-3 p-5 rounded-(--radius-lg) border border-(--border) bg-(--surface)">
        <h3 className="text-base font-semibold text-start font-heading">Disabled State</h3>
        <Collapsible disabled className="max-w-md space-y-2 w-full">
          <CollapsibleTrigger className="px-4 py-2.5 text-sm font-medium flex w-full items-center justify-between rounded-(--radius-md) border border-(--border) bg-(--background)">
            <span>Locked section</span>
            <IconChevronsDown className="size-4" />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <p className="px-4 py-2 text-xs text-(--color-grey-vibrant)">This content cannot be expanded while disabled.</p>
          </CollapsibleContent>
        </Collapsible>
      </section>
    </div>
  )
}
