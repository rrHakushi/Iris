"use client"

import * as React from "react"
import {
  Badge,
  Button,
  ButtonGroup,
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockFooter,
  CodeBlockHeader,
  CodeBlockTitle,
  Separator,
} from "@NamelessLiberty/hephaestus"
import type {
  CodeBlockBorderRadius,
  CodeBlockEffect,
  CodeBlockSize,
  CodeBlockVariant,
} from "@NamelessLiberty/hephaestus"
import { IconBrandTypescript, IconFileCode, IconTerminal2 } from "@NamelessLiberty/hephaestus/icons"

type DemoLanguage = "tsx" | "typescript" | "json" | "bash" | "css"

const SNIPPETS: Record<DemoLanguage, { filename: string; code: string }> = {
  tsx: {
    filename: "alert-demo.tsx",
    code: `import { CodeBlock, CodeBlockContent } from "@NamelessLiberty/hephaestus"

export function Demo() {
  const greeting = "Hello Hephaestus"
  return (
    <CodeBlock>
      <CodeBlockContent language="tsx" lineNumbers>
        {greeting}
      </CodeBlockContent>
    </CodeBlock>
  )
}`,
  },
  typescript: {
    filename: "highlight.ts",
    code: `type ThemeMode = "dark" | "light" | "amoled"

export function resolveShikiTheme(mode: ThemeMode): string {
  if (mode === "light") {
    return "github-light-default"
  }
  return "github-dark-default"
}`,
  },
  json: {
    filename: "package.json",
    code: `{
  "name": "@NamelessLiberty/hephaestus",
  "version": "0.0.1",
  "dependencies": {
    "shiki": "^4.6.0"
  }
}`,
  },
  bash: {
    filename: "terminal",
    code: `bun install
bun x tsc -p packages/hephaestus/tsconfig.json --noEmit
bun lint packages/hephaestus/src/index.ts`,
  },
  css: {
    filename: "tokens.css",
    code: `[data-slot="code-block"] span[style*="--shiki-dark"] {
  color: var(--shiki-dark);
}

[data-theme="light"] [data-slot="code-block"] span[style*="--shiki-light"] {
  color: var(--shiki-light);
}`,
  },
}

const LANGUAGES: DemoLanguage[] = ["tsx", "typescript", "json", "bash", "css"]
const VARIANTS: CodeBlockVariant[] = ["default", "outline", "filled", "destructive"]
const SIZES: CodeBlockSize[] = ["s", "m", "l"]
const RADII: CodeBlockBorderRadius[] = ["none", "s", "m", "l", "xl"]
const EFFECTS: CodeBlockEffect[] = ["none", "frost", "blur"]

const HIGHLIGHT_LINE_ONE = 3
const HIGHLIGHT_LINE_TWO = 4
const DIFF_ADDED_LINE = 5
const DIFF_REMOVED_LINE = 4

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

function CodeBlockPlayground() {
  const [language, setLanguage] = React.useState<DemoLanguage>("tsx")
  const [variant, setVariant] = React.useState<CodeBlockVariant>("default")
  const [size, setSize] = React.useState<CodeBlockSize>("m")
  const [borderRadius, setBorderRadius] =
    React.useState<CodeBlockBorderRadius>("l")
  const [effect, setEffect] = React.useState<CodeBlockEffect>("none")
  const [lineNumbers, setLineNumbers] = React.useState(true)
  const [wrap, setWrap] = React.useState(false)

  const current = SNIPPETS[language]

  return (
    <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
      <h3 className="font-heading text-base font-semibold text-start">
        Playground
      </h3>

      <div className="rounded-(--radius-md) border border-(--border) bg-gradient-to-br from-[color-mix(in_srgb,var(--color-primary-vibrant)_16%,var(--background))] via-(--background) to-[color-mix(in_srgb,var(--color-secondary-vibrant)_14%,var(--background))] p-5">
        <CodeBlock
          variant={variant}
          size={size}
          borderRadius={borderRadius}
          effect={effect}
        >
          <CodeBlockHeader>
            <CodeBlockTitle>
              <IconFileCode aria-hidden="true" />
              <span>{current.filename}</span>
            </CodeBlockTitle>
            <CodeBlockActions>
              <Badge size="xs" variant="outline">
                {language}
              </Badge>
              <CodeBlockCopyButton value={current.code} />
            </CodeBlockActions>
          </CodeBlockHeader>
          <CodeBlockContent
            language={language}
            lineNumbers={lineNumbers}
            wrap={wrap}
            highlightedLines={[HIGHLIGHT_LINE_ONE, HIGHLIGHT_LINE_TWO]}
          >
            {current.code}
          </CodeBlockContent>
          <CodeBlockFooter className="justify-between">
            <span>Highlighted via Shiki</span>
            <span>Dual dark/light theme</span>
          </CodeBlockFooter>
        </CodeBlock>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <OptionRow
          label="Language"
          options={LANGUAGES}
          value={language}
          onChange={setLanguage}
        />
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
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-(--color-dim-pastel)">
            Options
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              size="xs"
              variant={lineNumbers ? "primary" : "outline"}
              onClick={() => setLineNumbers((p) => !p)}
            >
              Line Numbers: {lineNumbers ? "On" : "Off"}
            </Button>
            <Button
              size="xs"
              variant={wrap ? "primary" : "outline"}
              onClick={() => setWrap((p) => !p)}
            >
              Wrap: {wrap ? "On" : "Off"}
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}

export default function CodeBlockPage() {
  const diffCode = `import { Button } from "@NamelessLiberty/hephaestus"

export function Action() {
  return <Button variant="outline">Old</Button>
  return <Button variant="primary">New</Button>
}`

  const cliCode = "bun add @NamelessLiberty/hephaestus shiki"

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <header className="space-y-1 text-start">
        <h2 className="font-heading text-2xl font-bold tracking-tight">
          Code Block
        </h2>
        <p className="text-sm text-(--color-dim-pastel)">
          Syntax-highlighted code container powered by Shiki with{" "}
          <code>CodeBlockHeader</code>, <code>CodeBlockTitle</code>,{" "}
          <code>CodeBlockActions</code>, <code>CodeBlockCopyButton</code>,{" "}
          <code>CodeBlockContent</code>, <code>CodeBlockLine</code>, and{" "}
          <code>CodeBlockFooter</code>.
        </p>
      </header>

      <CodeBlockPlayground />

      <Separator />

      <section className="grid gap-4 md:grid-cols-2">
        <CodeBlock>
          <CodeBlockHeader>
            <CodeBlockTitle>
              <IconBrandTypescript aria-hidden="true" />
              <span>Diff &amp; Line Numbers</span>
            </CodeBlockTitle>
            <CodeBlockActions>
              <CodeBlockCopyButton value={diffCode} />
            </CodeBlockActions>
          </CodeBlockHeader>
          <CodeBlockContent
            language="tsx"
            lineNumbers
            removedLines={[DIFF_REMOVED_LINE]}
            addedLines={[DIFF_ADDED_LINE]}
          >
            {diffCode}
          </CodeBlockContent>
        </CodeBlock>

        <CodeBlock size="s">
          <CodeBlockHeader>
            <CodeBlockTitle>
              <IconTerminal2 aria-hidden="true" />
              <span>Floating Copy Action</span>
            </CodeBlockTitle>
          </CodeBlockHeader>
          <CodeBlockActions>
            <CodeBlockCopyButton value={cliCode} />
          </CodeBlockActions>
          <CodeBlockContent language="bash">{cliCode}</CodeBlockContent>
        </CodeBlock>
      </section>
    </div>
  )
}
