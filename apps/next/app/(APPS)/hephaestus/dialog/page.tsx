"use client"

import * as React from "react"
import {
  Button,
  ButtonGroup,
  Dialog,
  DialogAction,
  DialogCancel,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Separator,
} from "@NamelessLiberty/hephaestus"
import type {
  ButtonBorderRadius,
  DialogEffect,
  DialogSize,
} from "@NamelessLiberty/hephaestus"
import { IconAlertTriangle, IconCheck, IconSparkles } from "@NamelessLiberty/hephaestus/icons"

const SIZES: DialogSize[] = ["xs", "s", "m", "l", "xl"]
const RADII: ButtonBorderRadius[] = ["none", "s", "m", "l", "xl"]
const EFFECTS: DialogEffect[] = ["none", "frost", "blur"]

function DialogPlayground() {
  const [size, setSize] = React.useState<DialogSize>("m")
  const [borderRadius, setBorderRadius] = React.useState<ButtonBorderRadius>("l")
  const [effect, setEffect] = React.useState<DialogEffect>("none")
  const [status, setStatus] = React.useState("Idle")

  return (
    <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-heading text-base font-semibold text-start">Playground</h3>
        <span className="font-mono text-xs text-(--color-dim-pastel)">Last action: {status}</span>
      </div>

      <div className="flex min-h-32 items-center justify-center rounded-(--radius-md) border border-(--border) bg-gradient-to-br from-[color-mix(in_srgb,var(--color-primary-vibrant)_20%,var(--background))] via-(--background) to-[color-mix(in_srgb,var(--color-secondary-vibrant)_18%,var(--background))] p-6">
        <Dialog>
          <DialogTrigger startIcon={<IconSparkles />}>Open Dialog</DialogTrigger>
          <DialogContent size={size} borderRadius={borderRadius} effect={effect}>
            <DialogHeader>
              <DialogTitle>Configure Workspace</DialogTitle>
              <DialogDescription>
                Size <code className="font-mono">{size}</code>, radius{" "}
                <code className="font-mono">{borderRadius}</code>, and effect{" "}
                <code className="font-mono">{effect}</code>.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogCancel onClick={() => setStatus("Cancelled")}>Cancel</DialogCancel>
              <DialogAction
                startIcon={<IconCheck />}
                onClick={() => setStatus("Confirmed")}
              >
                Confirm
              </DialogAction>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 text-start md:grid-cols-3">
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-(--color-dim-pastel)">Size</span>
          <ButtonGroup size="xs" variant="outline">
            {SIZES.map((s) => (
              <Button key={s} active={size === s} onClick={() => setSize(s)}>
                {s}
              </Button>
            ))}
          </ButtonGroup>
        </div>

        <div className="space-y-1.5">
          <span className="text-xs font-medium text-(--color-dim-pastel)">Border Radius</span>
          <ButtonGroup size="xs" variant="outline">
            {RADII.map((r) => (
              <Button key={r} active={borderRadius === r} onClick={() => setBorderRadius(r)}>
                {r}
              </Button>
            ))}
          </ButtonGroup>
        </div>

        <div className="space-y-1.5">
          <span className="text-xs font-medium text-(--color-dim-pastel)">Effect</span>
          <ButtonGroup size="xs" variant="outline">
            {EFFECTS.map((ef) => (
              <Button key={ef} active={effect === ef} onClick={() => setEffect(ef)}>
                {ef}
              </Button>
            ))}
          </ButtonGroup>
        </div>
      </div>
    </section>
  )
}

export default function DialogShowcasePage() {
  return (
    <div className="space-y-8">
      <header className="space-y-1 text-start">
        <h2 className="font-heading text-2xl font-semibold">Dialog</h2>
        <p className="text-sm text-(--color-dim-pastel)">
          Accessible modal dialog built with <code className="font-mono">DialogTrigger</code>,{" "}
          <code className="font-mono">DialogContent</code>, <code className="font-mono">DialogHeader</code>,{" "}
          <code className="font-mono">DialogTitle</code>, <code className="font-mono">DialogDescription</code>,{" "}
          <code className="font-mono">DialogFooter</code>, <code className="font-mono">DialogAction</code>, and{" "}
          <code className="font-mono">DialogCancel</code>.
        </p>
      </header>

      <DialogPlayground />

      <Separator />

      <section className="space-y-3 text-start">
        <h3 className="font-heading text-lg font-semibold">Destructive Confirmation</h3>
        <div className="flex flex-wrap items-center gap-3 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
          <Dialog closeOnBackdropClick={false}>
            <DialogTrigger variant="destructive" startIcon={<IconAlertTriangle />}>
              Delete Project
            </DialogTrigger>
            <DialogContent size="s">
              <DialogHeader>
                <DialogTitle>Delete project permanently?</DialogTitle>
                <DialogDescription>
                  Backdrop click is disabled on this modal. Choose Cancel or Delete to continue.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogCancel>Keep Project</DialogCancel>
                <DialogAction variant="destructive">Delete Forever</DialogAction>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </section>
    </div>
  )
}
