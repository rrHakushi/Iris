"use client"

import * as React from "react"
import { Button, ButtonGroup, Separator } from "@NamelessLiberty/hephaestus"
import type {
  SeparatorLabelPosition,
  SeparatorLineStyle,
  SeparatorSpacing,
  SeparatorThickness,
} from "@NamelessLiberty/hephaestus"

const LINE_STYLES: SeparatorLineStyle[] = ["solid", "dashed", "dotted"]
const THICKNESSES: SeparatorThickness[] = ["thin", "medium", "thick"]
const SPACINGS: SeparatorSpacing[] = ["none", "sm", "md", "lg"]
const LABEL_POSITIONS: SeparatorLabelPosition[] = ["start", "center", "end"]

function SeparatorPlayground() {
  const [lineStyle, setLineStyle] = React.useState<SeparatorLineStyle>("solid")
  const [thickness, setThickness] = React.useState<SeparatorThickness>("thin")
  const [spacing, setSpacing] = React.useState<SeparatorSpacing>("md")
  const [labelPosition, setLabelPosition] = React.useState<SeparatorLabelPosition>("center")
  const [showLabel, setShowLabel] = React.useState(true)

  return (
    <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
      <h3 className="font-heading text-base font-semibold text-start">Playground</h3>

      <div className="rounded-(--radius-md) border border-(--border) bg-(--background) p-6 text-start">
        <p className="text-sm text-(--color-grey-vibrant)">Content above separator</p>
        <Separator
          lineStyle={lineStyle}
          thickness={thickness}
          spacing={spacing}
          labelPosition={labelPosition}
        >
          {showLabel ? "SECTION" : undefined}
        </Separator>
        <p className="text-sm text-(--color-grey-vibrant)">Content below separator</p>
      </div>

      <div className="flex flex-wrap items-center gap-4 text-start">
        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-(--color-grey-vibrant)">Line Style</span>
          <ButtonGroup size="xs" variant="outline">
            {LINE_STYLES.map((ls) => (
              <Button key={ls} active={lineStyle === ls} onClick={() => setLineStyle(ls)}>
                {ls}
              </Button>
            ))}
          </ButtonGroup>
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-(--color-grey-vibrant)">Thickness</span>
          <ButtonGroup size="xs" variant="outline">
            {THICKNESSES.map((t) => (
              <Button key={t} active={thickness === t} onClick={() => setThickness(t)}>
                {t}
              </Button>
            ))}
          </ButtonGroup>
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-(--color-grey-vibrant)">Spacing</span>
          <ButtonGroup size="xs" variant="outline">
            {SPACINGS.map((sp) => (
              <Button key={sp} active={spacing === sp} onClick={() => setSpacing(sp)}>
                {sp}
              </Button>
            ))}
          </ButtonGroup>
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-(--color-grey-vibrant)">Label Position</span>
          <ButtonGroup size="xs" variant="outline">
            {LABEL_POSITIONS.map((pos) => (
              <Button key={pos} active={labelPosition === pos} onClick={() => setLabelPosition(pos)}>
                {pos}
              </Button>
            ))}
          </ButtonGroup>
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-(--color-grey-vibrant)">Label</span>
          <Button size="xs" variant={showLabel ? "primary" : "outline"} onClick={() => setShowLabel((v) => !v)}>
            label: {String(showLabel)}
          </Button>
        </div>
      </div>
    </section>
  )
}

export default function SeparatorShowcasePage() {
  return (
    <div className="space-y-8">
      <header className="space-y-1 text-start">
        <h2 className="font-heading text-2xl font-semibold">Separator</h2>
        <p className="text-sm text-(--color-grey-vibrant)">
          Horizontal and vertical visual or semantic dividers supporting stroke styles,
          thickness, spacing, and inline labels.
        </p>
      </header>

      <SeparatorPlayground />

      <Separator />

      {/* Horizontal Styles & Thickness */}
      <section className="space-y-3 text-start">
        <h3 className="font-heading text-lg font-semibold">Line Styles &amp; Thickness</h3>
        <div className="space-y-5 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
          {LINE_STYLES.map((ls) => (
            <div key={ls} className="space-y-2">
              <span className="font-mono text-xs text-(--color-grey-vibrant)">lineStyle=&quot;{ls}&quot;</span>
              <Separator lineStyle={ls} />
            </div>
          ))}
          {THICKNESSES.map((t) => (
            <div key={t} className="space-y-2">
              <span className="font-mono text-xs text-(--color-grey-vibrant)">thickness=&quot;{t}&quot;</span>
              <Separator thickness={t} />
            </div>
          ))}
        </div>
      </section>

      {/* Labeled Dividers */}
      <section className="space-y-3 text-start">
        <h3 className="font-heading text-lg font-semibold">Labeled Separators</h3>
        <div className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
          <Separator labelPosition="start">Start</Separator>
          <Separator labelPosition="center">OR</Separator>
          <Separator labelPosition="end">End</Separator>
        </div>
      </section>

      {/* Vertical Orientation */}
      <section className="space-y-3 text-start">
        <h3 className="font-heading text-lg font-semibold">Vertical Orientation</h3>
        <div className="flex h-12 items-center gap-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) px-5 text-sm">
          <span>Typography</span>
          <Separator orientation="vertical" decorative={false} />
          <span>Colors</span>
          <Separator orientation="vertical" lineStyle="dashed" decorative={false} />
          <span>Components</span>
        </div>
      </section>
    </div>
  )
}
