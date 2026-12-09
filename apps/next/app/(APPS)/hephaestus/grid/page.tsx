"use client"

import * as React from "react"
import {
  Badge,
  Button,
  ButtonGroup,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Grid,
  GridItem,
  Separator,
  Text,
} from "@NamelessLiberty/hephaestus"
import type {
  GridColumnCount,
  GridGap,
  GridMode,
} from "@NamelessLiberty/hephaestus"

const SAMPLE_CARDS = [
  { id: 1, title: "Tile 1", meta: "Primary block" },
  { id: 2, title: "Tile 2", meta: "Secondary block" },
  { id: 3, title: "Tile 3", meta: "Metrics block" },
  { id: 4, title: "Tile 4", meta: "Status block" },
  { id: 5, title: "Tile 5", meta: "Activity block" },
  { id: 6, title: "Tile 6", meta: "Archive block" },
]

const DEFAULT_COLUMNS: GridColumnCount = 3
const FOUR_CARD_COUNT = 4
const FIVE_CARD_COUNT = 5
const PLAYGROUND_MODES: GridMode[] = ["fixed", "auto-fit", "auto-fill"]
const COLUMN_OPTIONS: GridColumnCount[] = [1, 2, DEFAULT_COLUMNS, FOUR_CARD_COUNT, 6]
const GAP_OPTIONS: GridGap[] = ["none", "xs", "s", "m", "l", "xl"]
const MIN_WIDTH_OPTIONS = ["10rem", "13rem", "16rem", "20rem"]

function DemoCell({
  title,
  subtitle,
  badge,
}: {
  title: string
  subtitle?: string
  badge?: string
}) {
  return (
    <Card
      variant="default"
      size="s"
      borderRadius="m"
      className="h-full justify-between"
    >
      <CardHeader className="px-4">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-sm">{title}</CardTitle>
          {badge !== undefined ? (
            <Badge size="xs" variant="secondary">
              {badge}
            </Badge>
          ) : null}
        </div>
        {subtitle !== undefined ? (
          <CardDescription>{subtitle}</CardDescription>
        ) : null}
      </CardHeader>
    </Card>
  )
}

function GridPlaygroundControls({
  mode,
  setMode,
  columns,
  setColumns,
  minColumnWidth,
  setMinColumnWidth,
  gap,
  setGap,
  equalHeight,
  setEqualHeight,
}: {
  mode: GridMode
  setMode: (next: GridMode) => void
  columns: GridColumnCount
  setColumns: (next: GridColumnCount) => void
  minColumnWidth: string
  setMinColumnWidth: (next: string) => void
  gap: GridGap
  setGap: (next: GridGap) => void
  equalHeight: boolean
  setEqualHeight: React.Dispatch<React.SetStateAction<boolean>>
}) {
  return (
    <div className="flex flex-wrap gap-4">
      <div className="space-y-1.5">
        <Text size="xs" variant="muted" weight="medium">
          Mode
        </Text>
        <ButtonGroup size="xs" attached>
          {PLAYGROUND_MODES.map((m) => (
            <Button
              key={m}
              variant={mode === m ? "primary" : "outline"}
              onClick={() => setMode(m)}
            >
              {m}
            </Button>
          ))}
        </ButtonGroup>
      </div>

      {mode === "fixed" ? (
        <div className="space-y-1.5">
          <Text size="xs" variant="muted" weight="medium">
            Columns
          </Text>
          <ButtonGroup size="xs" attached>
            {COLUMN_OPTIONS.map((col) => (
              <Button
                key={col}
                variant={columns === col ? "primary" : "outline"}
                onClick={() => setColumns(col)}
              >
                {col}
              </Button>
            ))}
          </ButtonGroup>
        </div>
      ) : (
        <div className="space-y-1.5">
          <Text size="xs" variant="muted" weight="medium">
            Min Column Width
          </Text>
          <ButtonGroup size="xs" attached>
            {MIN_WIDTH_OPTIONS.map((width) => (
              <Button
                key={width}
                variant={minColumnWidth === width ? "primary" : "outline"}
                onClick={() => setMinColumnWidth(width)}
              >
                {width}
              </Button>
            ))}
          </ButtonGroup>
        </div>
      )}

      <div className="space-y-1.5">
        <Text size="xs" variant="muted" weight="medium">
          Gap
        </Text>
        <ButtonGroup size="xs" attached>
          {GAP_OPTIONS.map((g) => (
            <Button
              key={g}
              variant={gap === g ? "primary" : "outline"}
              onClick={() => setGap(g)}
            >
              {g}
            </Button>
          ))}
        </ButtonGroup>
      </div>

      <div className="space-y-1.5">
        <Text size="xs" variant="muted" weight="medium">
          Row Height
        </Text>
        <Button
          size="xs"
          variant={equalHeight ? "primary" : "outline"}
          onClick={() => setEqualHeight((prev) => !prev)}
        >
          {equalHeight ? "Equal" : "Natural"}
        </Button>
      </div>
    </div>
  )
}

function GridPlayground() {
  const [mode, setMode] = React.useState<GridMode>("auto-fit")
  const [columns, setColumns] = React.useState<GridColumnCount>(DEFAULT_COLUMNS)
  const [minColumnWidth, setMinColumnWidth] = React.useState("13rem")
  const [gap, setGap] = React.useState<GridGap>("m")
  const [equalHeight, setEqualHeight] = React.useState(true)

  return (
    <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Text as="div" size="m" weight="semibold">
          Playground
        </Text>
        <Badge size="xs" variant="outline">
          {mode === "fixed"
            ? `${columns} fixed cols`
            : `${mode} · min ${minColumnWidth}`}
        </Badge>
      </div>

      <GridPlaygroundControls
        mode={mode}
        setMode={setMode}
        columns={columns}
        setColumns={setColumns}
        minColumnWidth={minColumnWidth}
        setMinColumnWidth={setMinColumnWidth}
        gap={gap}
        setGap={setGap}
        equalHeight={equalHeight}
        setEqualHeight={setEqualHeight}
      />

      <div className="rounded-(--radius-md) border border-(--border) bg-(--background) p-4">
        <Grid
          mode={mode}
          columns={mode === "fixed" ? columns : undefined}
          minColumnWidth={mode === "fixed" ? undefined : minColumnWidth}
          gap={gap}
          equalHeight={equalHeight}
        >
          {SAMPLE_CARDS.map((card) => (
            <DemoCell key={card.id} title={card.title} subtitle={card.meta} />
          ))}
        </Grid>
      </div>
    </section>
  )
}

function FixedAndResponsiveSection() {
  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <Text as="div" size="l" weight="semibold">
          Fixed &amp; Screen Breakpoints
        </Text>
        <Text size="s" variant="muted">
          Pass a number for a fixed column count or a breakpoint map to adapt
          columns by viewport size.
        </Text>
      </div>

      <div className="space-y-2">
        <Text size="xs" variant="muted" weight="medium">
          Fixed (columns=&#123;3&#125;)
        </Text>
        <Grid columns={3} gap="s">
          <DemoCell title="Col 1" subtitle="Always 3 columns" />
          <DemoCell title="Col 2" subtitle="Always 3 columns" />
          <DemoCell title="Col 3" subtitle="Always 3 columns" />
        </Grid>
      </div>

      <div className="space-y-2">
        <Text size="xs" variant="muted" weight="medium">
          Breakpoint Responsive (1 → 2 sm → 3 md → 4 lg)
        </Text>
        <Grid columns={{ base: 1, sm: 2, md: 3, lg: 4 }} gap="m" equalHeight>
          {SAMPLE_CARDS.slice(0, FOUR_CARD_COUNT).map((card) => (
            <DemoCell
              key={card.id}
              title={card.title}
              subtitle="Scales cleanly with breakpoints"
            />
          ))}
        </Grid>
      </div>
    </section>
  )
}

function FluidAndSpanSection() {
  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <Text as="div" size="l" weight="semibold">
          Flexible Fluid Tracks &amp; Spanning
        </Text>
        <Text size="s" variant="muted">
          Use `minColumnWidth` with `auto-fit` for intrinsic responsive grids, or
          combine `GridItem` spans for bento layouts.
        </Text>
      </div>

      <div className="space-y-2">
        <Text size="xs" variant="muted" weight="medium">
          Fluid Auto-Fit (minColumnWidth=&quot;12rem&quot;)
        </Text>
        <Grid mode="auto-fit" minColumnWidth="12rem" gap="m" equalHeight>
          {SAMPLE_CARDS.slice(0, FIVE_CARD_COUNT).map((card) => (
            <DemoCell key={card.id} title={card.title} subtitle="Auto-fit" />
          ))}
        </Grid>
      </div>

      <div className="space-y-2">
        <Text size="xs" variant="muted" weight="medium">
          GridItem Spans (colSpan / rowSpan)
        </Text>
        <Grid columns={{ base: 1, md: 3 }} gap="m" equalHeight>
          <GridItem colSpan={{ base: 1, md: 2 }} rowSpan={{ base: 1, md: 2 }}>
            <Card variant="default" effect="frost" className="h-full">
              <CardHeader>
                <CardTitle>Featured Span (2×2 on md+)</CardTitle>
                <CardDescription>
                  Expands across 2 columns and 2 rows on medium+ screens.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Text size="s" variant="muted">
                  Collapses to a single column stack on mobile viewports.
                </Text>
              </CardContent>
            </Card>
          </GridItem>
          <GridItem>
            <DemoCell title="Side Slot A" badge="1×1" />
          </GridItem>
          <GridItem>
            <DemoCell title="Side Slot B" badge="1×1" />
          </GridItem>
          <GridItem colSpan="full">
            <DemoCell
              title="Full-Width Footer Span"
              subtitle='colSpan="full" spans across all active columns'
              badge="full"
            />
          </GridItem>
        </Grid>
      </div>
    </section>
  )
}

export default function GridShowcasePage() {
  return (
    <div className="mx-auto max-w-5xl space-y-8 p-6">
      <div className="space-y-1">
        <Text as="div" size="xl" weight="bold">
          Grid
        </Text>
        <Text size="s" variant="muted">
          Fixed, breakpoint-responsive, and fluid CSS Grid layout containers
          with GridItem span controls.
        </Text>
      </div>

      <GridPlayground />
      <Separator />
      <FixedAndResponsiveSection />
      <Separator />
      <FluidAndSpanSection />
    </div>
  )
}
