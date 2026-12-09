"use client"

import * as React from "react"
import {
  Badge,
  Button,
  ButtonGroup,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Separator,
} from "@NamelessLiberty/hephaestus"
import type {
  CardBorderRadius,
  CardEffect,
  CardSize,
  CardVariant,
} from "@NamelessLiberty/hephaestus"
import { IconDots, IconSparkles } from "@NamelessLiberty/hephaestus/icons"

const VARIANTS: CardVariant[] = ["default", "outline", "filled", "ghost"]
const SIZES: CardSize[] = ["s", "m", "l"]
const RADII: CardBorderRadius[] = ["none", "s", "m", "l", "xl"]
const EFFECTS: CardEffect[] = ["none", "frost", "blur"]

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

function CardPlayground() {
  const [variant, setVariant] = React.useState<CardVariant>("default")
  const [size, setSize] = React.useState<CardSize>("m")
  const [borderRadius, setBorderRadius] = React.useState<CardBorderRadius>("l")
  const [effect, setEffect] = React.useState<CardEffect>("none")

  return (
    <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
      <h3 className="font-heading text-base font-semibold text-start">
        Playground
      </h3>

      <div className="flex items-center justify-center rounded-(--radius-md) border border-(--border) bg-gradient-to-br from-[color-mix(in_srgb,var(--color-primary-vibrant)_20%,var(--background))] via-(--background) to-[color-mix(in_srgb,var(--color-secondary-vibrant)_18%,var(--background))] p-6">
        <Card
          variant={variant}
          size={size}
          borderRadius={borderRadius}
          effect={effect}
          className="w-full max-w-md"
        >
          <CardHeader>
            <CardTitle>Hephaestus Release</CardTitle>
            <CardDescription>
              Composable card header, action, content, and footer.
            </CardDescription>
            <CardAction>
              <Button variant="ghost" size="xs" iconOnly aria-label="More options">
                <IconDots />
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-(--foreground)">
              Cards adapt spacing via <code>--card-spacing</code> and support
              surface, outline, filled, ghost, frost, and blur treatments.
            </p>
          </CardContent>
          <CardFooter className="justify-between border-t">
            <Badge variant="positive" startIcon={<IconSparkles />}>
              Ready
            </Badge>
            <Button size="xs" variant="primary">
              Deploy
            </Button>
          </CardFooter>
        </Card>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <OptionRow
          label="Variant"
          options={VARIANTS}
          value={variant}
          onChange={setVariant}
        />
        <OptionRow label="Size" options={SIZES} value={size} onChange={setSize} />
        <OptionRow
          label="Border Radius"
          options={RADII}
          value={borderRadius}
          onChange={setBorderRadius}
        />
        <OptionRow
          label="Effect"
          options={EFFECTS}
          value={effect}
          onChange={setEffect}
        />
      </div>
    </section>
  )
}

export default function CardPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <header className="space-y-1 text-start">
        <h2 className="font-heading text-2xl font-bold tracking-tight">Card</h2>
        <p className="text-sm text-(--color-dim-pastel)">
          Structured container with <code>CardHeader</code>,{" "}
          <code>CardTitle</code>, <code>CardDescription</code>,{" "}
          <code>CardAction</code>, <code>CardContent</code>, and{" "}
          <code>CardFooter</code>.
        </p>
      </header>

      <CardPlayground />

      <Separator />

      <section className="grid gap-4 md:grid-cols-2">
        <Card variant="outline" size="s">
          <CardHeader className="border-b">
            <CardTitle>Compact Card</CardTitle>
            <CardDescription>Uses size=&quot;s&quot; and outline variant.</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-(--foreground)">
              Ideal for dense dashboards and side panels.
            </p>
          </CardContent>
        </Card>

        <Card variant="filled" size="l">
          <CardHeader>
            <CardTitle>Filled Card</CardTitle>
            <CardDescription>Uses size=&quot;l&quot; and filled variant.</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-(--foreground)">
              Soft accent surface with generous internal padding.
            </p>
          </CardContent>
        </Card>
      </section>
    </div>
  )
}
