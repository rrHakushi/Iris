"use client"

import * as React from "react"
import { Button, ButtonGroup, ScrollContainer, Separator } from "@NamelessLiberty/hephaestus"

const LIMIT_TWO = 2
const LIMIT_THREE = 3
const LIMIT_FIVE = 5
const LIMITS = [LIMIT_TWO, LIMIT_THREE, LIMIT_FIVE]
const ITEM_COUNT = 8

const ITEMS = Array.from({ length: ITEM_COUNT }, (_, i) => ({
  id: i + 1,
  title: `Log Entry #${i + 1}`,
  subtitle: `Worker processed batch ${i + 1} cleanly.`,
}))

function ScrollContainerPlayground() {
  const [limit, setLimit] = React.useState<number>(LIMIT_THREE)
  const [scrollbar, setScrollbar] = React.useState(false)

  return (
    <section className="space-y-4 p-5 rounded-(--radius-lg) border border-(--border) bg-(--surface)">
      <h3 className="text-base font-semibold text-start font-heading">Playground</h3>

      <div className="p-4 rounded-(--radius-md) border border-(--border) bg-(--background)">
        <ScrollContainer limit={limit} scrollbar={scrollbar}>
          {ITEMS.map((item) => (
            <div key={item.id} className="px-3.5 py-2.5 flex items-center justify-between rounded-(--radius-md) border border-(--border) bg-(--surface) text-start">
              <div>
                <p className="text-sm font-medium">{item.title}</p>
                <p className="text-xs text-(--color-grey-vibrant)">{item.subtitle}</p>
              </div>
              <span className="text-xs font-mono text-(--color-grey-vibrant)">#{item.id}</span>
            </div>
          ))}
        </ScrollContainer>
      </div>

      <div className="gap-4 flex flex-wrap items-center text-start">
        <div className="space-y-1.5">
          <span className="text-xs font-medium block text-(--color-grey-vibrant)">Limit</span>
          <ButtonGroup size="xs" variant="outline">
            {LIMITS.map((l) => (
              <Button key={l} active={limit === l} onClick={() => setLimit(l)}>
                {l} items
              </Button>
            ))}
          </ButtonGroup>
        </div>

        <div className="space-y-1.5">
          <span className="text-xs font-medium block text-(--color-grey-vibrant)">Scrollbar</span>
          <Button size="xs" variant={scrollbar ? "primary" : "outline"} onClick={() => setScrollbar((v) => !v)}>
            scrollbar: {String(scrollbar)}
          </Button>
        </div>
      </div>
    </section>
  )
}

export default function ScrollContainerShowcasePage() {
  return (
    <div className="space-y-8">
      <header className="space-y-1 text-start">
        <h2 className="text-2xl font-semibold font-heading">Scroll Container</h2>
        <p className="text-sm text-(--color-grey-vibrant)">
          Measures child heights to cap visible items via <code className="font-mono">limit</code> and toggles custom scrollbars.
        </p>
      </header>

      <ScrollContainerPlayground />

      <Separator />

      <section className="space-y-3 text-start">
        <h3 className="text-lg font-semibold font-heading">Horizontal Scroll</h3>
        <div className="p-5 rounded-(--radius-lg) border border-(--border) bg-(--surface)">
          <ScrollContainer orientation="horizontal" limit={LIMIT_THREE} scrollbar>
            {ITEMS.map((item) => (
              <div key={item.id} className="w-48 p-4 shrink-0 rounded-(--radius-md) border border-(--border) bg-(--background)">
                <p className="text-sm font-medium">{item.title}</p>
                <p className="mt-1 text-xs text-(--color-grey-vibrant)">{item.subtitle}</p>
              </div>
            ))}
          </ScrollContainer>
        </div>
      </section>
    </div>
  )
}
