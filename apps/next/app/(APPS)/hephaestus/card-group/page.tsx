"use client"

import * as React from "react"
import {
  Badge,
  Button,
  ButtonGroup,
  Card,
  CardContent,
  CardDescription,
  CardGroup,
  CardHeader,
  CardTitle,
  Separator,
  Text,
} from "@NamelessLiberty/hephaestus"
import type {
  CardGroupControlsPlacement,
  CardGroupGap,
  CardGroupLayout,
  CardGroupOrientation,
  CardGroupVariant,
} from "@NamelessLiberty/hephaestus"

const LAYOUTS: CardGroupLayout[] = ["carousel", "grid"]
const ORIENTATIONS: CardGroupOrientation[] = ["horizontal", "vertical"]
const VARIANTS: CardGroupVariant[] = ["none", "card"]
const CONTROLS: CardGroupControlsPlacement[] = ["floating", "header", "none"]
const GAPS: CardGroupGap[] = ["s", "m", "l"]

const SAMPLE_ITEMS = Array.from({ length: 10 }, (_, idx) => ({
  id: idx + 1,
  title: `Module ${idx + 1}`,
  tag: idx % 2 === 0 ? "Core" : "Extra",
  description: "Composable Hephaestus card inside CardGroup.",
}))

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
      <Text size="xs" variant="dim" weight="medium">
        {label}
      </Text>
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

export default function CardGroupPage() {
  const [layout, setLayout] = React.useState<CardGroupLayout>("carousel")
  const [orientation, setOrientation] = React.useState<CardGroupOrientation>("horizontal")
  const [variant, setVariant] = React.useState<CardGroupVariant>("card")
  const [controlsPlacement, setControlsPlacement] = React.useState<CardGroupControlsPlacement>("header")
  const [gap, setGap] = React.useState<CardGroupGap>("m")
  const [expandable, setExpandable] = React.useState(true)

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <header className="space-y-1 text-start">
        <h2 className="font-heading text-2xl font-bold tracking-tight">Card Group</h2>
        <p className="text-sm text-(--color-dim-pastel)">
          Universal container switching seamlessly between smooth Carousel and responsive Grid modes,
          with header/floating controls, wheel/drag scroll, and an expandable grid toggle.
        </p>
      </header>

      <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
        <div className="grid gap-3 md:grid-cols-3">
          <OptionRow label="Layout" options={LAYOUTS} value={layout} onChange={setLayout} />
          <OptionRow label="Orientation" options={ORIENTATIONS} value={orientation} onChange={setOrientation} />
          <OptionRow label="Variant" options={VARIANTS} value={variant} onChange={setVariant} />
          <OptionRow label="Controls" options={CONTROLS} value={controlsPlacement} onChange={setControlsPlacement} />
          <OptionRow label="Gap" options={GAPS} value={gap} onChange={setGap} />
          <div className="space-y-1.5">
            <Text size="xs" variant="dim" weight="medium">
              Expandable
            </Text>
            <ButtonGroup size="xs" attached>
              <Button variant={expandable ? "primary" : "outline"} onClick={() => setExpandable(true)}>
                On
              </Button>
              <Button variant={!expandable ? "primary" : "outline"} onClick={() => setExpandable(false)}>
                Off
              </Button>
            </ButtonGroup>
          </div>
        </div>
      </section>

      <Separator />

      <CardGroup
        title="Universal CardGroup"
        subtitle="Supports arbitrary cards in carousel or responsive grid mode"
        layout={layout}
        orientation={orientation}
        variant={variant}
        controlsPlacement={controlsPlacement}
        gap={gap}
        expandable={expandable}
        minColumnWidth="13rem"
        viewportClassName={orientation === "vertical" && layout === "carousel" ? "max-h-80" : undefined}
      >
        {SAMPLE_ITEMS.map((item) => (
          <Card
            key={item.id}
            variant="default"
            size="s"
            borderRadius="l"
            effect="frost"
            className={layout === "carousel" && orientation === "horizontal" ? "w-52 shrink-0" : "h-full w-full"}
          >
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-sm">{item.title}</CardTitle>
                <Badge size="xs" variant="outline" effect="frost">
                  {item.tag}
                </Badge>
              </div>
              <CardDescription>{item.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <Text size="xs" variant="dim">
                Index #{item.id}
              </Text>
            </CardContent>
          </Card>
        ))}
      </CardGroup>
    </div>
  )
}
