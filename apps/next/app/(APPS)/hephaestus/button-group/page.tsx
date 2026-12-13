"use client"

import * as React from "react"
import {
  Button,
  ButtonGroup,
  ButtonGroupSeparator,
  ButtonGroupText,
  Separator,
} from "@NamelessLiberty/hephaestus"
import type { ButtonGroupOrientation, ButtonSize } from "@NamelessLiberty/hephaestus"
import {
  IconAlignCenter,
  IconAlignLeft,
  IconAlignRight,
  IconChevronDown,
  IconCopy,
  IconDownload,
  IconLink,
  IconMinus,
  IconPlus,
  IconShare,
} from "@NamelessLiberty/hephaestus/icons"

const SIZES: ButtonSize[] = ["xs", "s", "m", "l", "xl"]
const ORIENTATIONS: ButtonGroupOrientation[] = ["horizontal", "vertical"]

function ButtonGroupPlayground() {
  const [orientation, setOrientation] = React.useState<ButtonGroupOrientation>("horizontal")
  const [size, setSize] = React.useState<ButtonSize>("m")
  const [attached, setAttached] = React.useState(true)
  const [dividers, setDividers] = React.useState(false)
  const [align, setAlign] = React.useState<"left" | "center" | "right">("left")

  return (
    <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
      <h3 className="font-heading text-base font-semibold text-start">Playground</h3>

      <div className="flex min-h-36 items-center justify-center rounded-(--radius-md) border border-(--border) bg-(--background) p-6">
        <ButtonGroup
          orientation={orientation}
          size={size}
          attached={attached}
          dividers={dividers}
          variant="outline"
        >
          <Button active={align === "left"} iconOnly aria-label="Align left" onClick={() => setAlign("left")}>
            <IconAlignLeft />
          </Button>
          <Button active={align === "center"} iconOnly aria-label="Align center" onClick={() => setAlign("center")}>
            <IconAlignCenter />
          </Button>
          <Button active={align === "right"} iconOnly aria-label="Align right" onClick={() => setAlign("right")}>
            <IconAlignRight />
          </Button>
        </ButtonGroup>
      </div>

      <div className="flex flex-wrap items-center gap-4 text-start">
        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-(--color-grey-vibrant)">Orientation</span>
          <ButtonGroup size="xs" variant="outline">
            {ORIENTATIONS.map((o) => (
              <Button key={o} active={orientation === o} onClick={() => setOrientation(o)}>
                {o}
              </Button>
            ))}
          </ButtonGroup>
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-(--color-grey-vibrant)">Size</span>
          <ButtonGroup size="xs" variant="outline">
            {SIZES.map((s) => (
              <Button key={s} active={size === s} onClick={() => setSize(s)}>
                {s}
              </Button>
            ))}
          </ButtonGroup>
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-(--color-grey-vibrant)">Attached</span>
          <Button size="xs" variant={attached ? "primary" : "outline"} onClick={() => setAttached((v) => !v)}>
            attached: {String(attached)}
          </Button>
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-(--color-grey-vibrant)">Dividers</span>
          <Button size="xs" variant={dividers ? "primary" : "outline"} onClick={() => setDividers((v) => !v)}>
            dividers: {String(dividers)}
          </Button>
        </div>
      </div>
    </section>
  )
}

function ButtonGroupSubcomponentsSection() {
  return (
    <section className="space-y-3 text-start">
      <h3 className="font-heading text-lg font-semibold">
        Subcomponents: ButtonGroupText &amp; ButtonGroupSeparator
      </h3>
      <div className="flex flex-col gap-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
        <div className="space-y-2">
          <span className="block font-mono text-xs text-(--color-grey-vibrant)">
            ButtonGroupText
          </span>
          <ButtonGroup size="m" variant="outline">
            <ButtonGroupText>
              <IconLink className="size-4" />
              <span>https://iris.local/</span>
            </ButtonGroupText>
            <Button startIcon={<IconCopy />}>Copy</Button>
          </ButtonGroup>
        </div>

        <Separator lineStyle="dashed" />

        <div className="space-y-2">
          <span className="block font-mono text-xs text-(--color-grey-vibrant)">
            ButtonGroupSeparator (Full vs Partial, Filled vs Outline)
          </span>
          <div className="flex flex-wrap items-center gap-4">
            <ButtonGroup size="m" variant="primary">
              <Button startIcon={<IconDownload />}>Full</Button>
              <ButtonGroupSeparator length="full" />
              <Button iconOnly aria-label="More download options">
                <IconChevronDown />
              </Button>
            </ButtonGroup>

            <ButtonGroup size="m" variant="primary">
              <Button startIcon={<IconDownload />}>Partial</Button>
              <ButtonGroupSeparator length="partial" />
              <Button iconOnly aria-label="More download options">
                <IconChevronDown />
              </Button>
            </ButtonGroup>

            <ButtonGroup size="m" variant="outline">
              <Button startIcon={<IconShare />}>Full</Button>
              <ButtonGroupSeparator length="full" />
              <Button iconOnly aria-label="Copy link">
                <IconCopy />
              </Button>
            </ButtonGroup>

            <ButtonGroup size="m" variant="outline">
              <Button startIcon={<IconShare />}>Partial</Button>
              <ButtonGroupSeparator length="partial" />
              <Button iconOnly aria-label="Copy link">
                <IconCopy />
              </Button>
            </ButtonGroup>
          </div>
        </div>
      </div>
    </section>
  )
}

export default function ButtonGroupShowcasePage() {
  return (
    <div className="space-y-8">
      <header className="space-y-1 text-start">
        <h2 className="font-heading text-2xl font-semibold">Button Group</h2>
        <p className="text-sm text-(--color-grey-vibrant)">
          Groups related <code className="font-mono">Button</code> actions with shared context
          defaults alongside <code className="font-mono">ButtonGroupSeparator</code> and{" "}
          <code className="font-mono">ButtonGroupText</code>.
        </p>
      </header>

      <ButtonGroupPlayground />

      <Separator />

      {/* Sizes */}
      <section className="space-y-3 text-start">
        <h3 className="font-heading text-lg font-semibold">Sizes (Context Propagated)</h3>
        <div className="flex flex-col gap-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
          {SIZES.map((s) => (
            <div key={s} className="flex flex-wrap items-center gap-3">
              <span className="w-8 font-mono text-xs text-(--color-grey-vibrant)">{s}</span>
              <ButtonGroup size={s} variant="outline">
                <Button>First</Button>
                <Button>Second</Button>
                <Button>Third</Button>
              </ButtonGroup>
            </div>
          ))}
        </div>
      </section>

      {/* Orientations */}
      <section className="space-y-3 text-start">
        <h3 className="font-heading text-lg font-semibold">Horizontal &amp; Vertical</h3>
        <div className="flex flex-wrap items-start gap-8 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
          <div className="space-y-2">
            <span className="block font-mono text-xs text-(--color-grey-vibrant)">
              orientation=&quot;horizontal&quot;
            </span>
            <ButtonGroup orientation="horizontal" variant="outline">
              <Button startIcon={<IconMinus />}>Decrease</Button>
              <Button startIcon={<IconPlus />}>Increase</Button>
            </ButtonGroup>
          </div>

          <div className="space-y-2">
            <span className="block font-mono text-xs text-(--color-grey-vibrant)">
              orientation=&quot;vertical&quot;
            </span>
            <ButtonGroup orientation="vertical" variant="outline">
              <Button>Top</Button>
              <Button>Middle</Button>
              <Button>Bottom</Button>
            </ButtonGroup>
          </div>
        </div>
      </section>

      <ButtonGroupSubcomponentsSection />
    </div>
  )
}
