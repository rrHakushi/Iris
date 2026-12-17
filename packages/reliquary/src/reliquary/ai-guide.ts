"use client"

import {
  COMPONENT_CATEGORIES,
  COMPONENT_REGISTRY,
  type ComponentPropSchema,
  type ComponentRegistryEntry,
} from "@NamelessLiberty/hephaestus"
import { ICON_REGISTRY } from "@NamelessLiberty/hephaestus/icons"

export interface ReliquaryAiGuideBookContext {
  id?: string
  title?: string
  description?: string | null
}

function formatPropValue(value: unknown): string {
  if (value === undefined) return "—"
  if (typeof value === "string") {
    const escaped = value.replace(/\n/g, "\\n")
    return `\`"${escaped.length > 48 ? `${escaped.slice(0, 45)}...` : escaped}"\``
  }
  return `\`${JSON.stringify(value)}\``
}

function formatPropRow(prop: ComponentPropSchema): string {
  const options = prop.options && prop.options.length > 0 ? prop.options.map((o) => `\`${String(o)}\``).join(", ") : "—"
  const defaultVal = formatPropValue(prop.defaultValue)
  const desc = prop.description ? prop.description.replace(/\|/g, "\\|") : "—"
  return `| \`${prop.name}\` | \`${prop.kind}\` | ${options} | ${defaultVal} | ${desc} |`
}

function formatComponentSection(entry: ComponentRegistryEntry): string {
  const lines: string[] = []
  const badges: string[] = []
  if (entry.acceptsChildren) badges.push("acceptsChildren")
  if (entry.textContent) badges.push("textContent")
  if (entry.compoundParent) badges.push(`subcomponent of \`${entry.compoundParent}\``)

  lines.push(`#### \`${entry.name}\`${badges.length > 0 ? ` (${badges.join(", ")})` : ""}`)
  lines.push("")
  lines.push(entry.description)

  if (entry.subcomponents && entry.subcomponents.length > 0) {
    lines.push("")
    lines.push(`- **Subcomponents:** ${entry.subcomponents.map((s) => `\`${s}\``).join(", ")}`)
  }

  if (entry.props.length > 0) {
    lines.push("")
    lines.push("| Prop | Kind | Options | Default | Description |")
    lines.push("| --- | --- | --- | --- | --- |")
    for (const prop of entry.props) {
      lines.push(formatPropRow(prop))
    }
  } else {
    lines.push("")
    lines.push("_No custom props._")
  }

  return lines.join("\n")
}

/**
 * Generates the default Markdown AI guide for a Reliquary book from the live
 * Hephaestus component and icon registries.
 */
export function generateDefaultReliquaryAiGuideMarkdown(book?: ReliquaryAiGuideBookContext): string {
  const bookTitle = book?.title?.trim() || "Reliquary Book"
  const lines: string[] = []

  lines.push(`# ${bookTitle} — AI Authoring Guide`)
  lines.push("")
  if (book?.description?.trim()) {
    lines.push(`> ${book.description.trim()}`)
    lines.push("")
  }
  if (book?.id) {
    lines.push(`- **Book ID:** \`${book.id}\``)
  }
  lines.push("- **Format:** Reliquary v1 JSON AST (`ReliquarySchema`)")
  lines.push("- **Customization:** This page is editable per book so you can adapt conventions, preferred components, or examples for this book.")
  lines.push("")

  lines.push("## 1. How to Structure Reliquary JSON")
  lines.push("")
  lines.push("Every Reliquary page is a JSON object matching `ReliquarySchema` (`version: 1`):")
  lines.push("")
  lines.push("```json")
  lines.push(
    JSON.stringify(
      {
        version: 1,
        meta: {
          title: "Page Title",
          description: "Optional short page description",
          icon: "IconBook",
        },
        root: {
          type: "Grid",
          props: { columns: 1, gap: "l" },
          children: [
            { type: "Header", props: { size: 1 }, children: ["Page Title"] },
            { type: "Text", props: { variant: "muted" }, children: ["Short introduction."] },
            { type: "Separator" },
            {
              type: "Alert",
              props: { priority: "low" },
              children: [
                { type: "AlertHeader", children: ["Tip"] },
                { type: "AlertBody", children: ["Use default component props unless a different value is needed."] },
              ],
            },
          ],
        },
      },
      null,
      2
    )
  )
  lines.push("```")
  lines.push("")
  lines.push("### Authoring Rules")
  lines.push("")
  lines.push("1. **`version` must be `1`.**")
  lines.push("2. **`root` is a `ReliquaryNode`**: `{ id?: string, type: string, props?: Record<string, unknown>, children?: Array<ReliquaryNode | string | number> }`.")
  lines.push("3. **Use registered `type` names only**: Every `node.type` must match a `name` in the Available Components list below.")
  lines.push("4. **Prefer default component values**: Omit props that match the component's default unless a different value is required.")
  lines.push("5. **`$slot` props for ReactNode values**: For props with kind `slot`, pass `{ \"$slot\": ReliquaryNode | ReliquaryNode[] }`:")
  lines.push("")
  lines.push("```json")
  lines.push(
    JSON.stringify(
      {
        type: "Tooltip",
        props: {
          content: { $slot: { type: "Text", children: ["Helpful tooltip"] } },
        },
        children: [{ type: "Button", children: ["Hover me"] }],
      },
      null,
      2
    )
  )
  lines.push("```")
  lines.push("")

  lines.push("## 2. Available Components & Props")
  lines.push("")
  lines.push(`Total registered components: **${COMPONENT_REGISTRY.length}** (from \`@NamelessLiberty/hephaestus\`).`)
  lines.push("")

  for (const cat of COMPONENT_CATEGORIES) {
    const entries = COMPONENT_REGISTRY.filter((c) => c.category === cat.id)
    if (entries.length === 0) continue

    lines.push(`### ${cat.label} (\`${cat.id}\`)`)
    lines.push("")
    for (const entry of entries) {
      lines.push(formatComponentSection(entry))
      lines.push("")
    }
  }

  lines.push("## 3. Available Icons")
  lines.push("")
  lines.push(`Total registered icons: **${ICON_REGISTRY.length}** (from \`@NamelessLiberty/hephaestus/icons\`). Pass the exact icon name string (e.g. \`"IconBook"\`) to any \`icon\` prop or page/node icon field.`)
  lines.push("")

  const iconsByCategory = new Map<string, string[]>()
  for (const icon of ICON_REGISTRY) {
    const list = iconsByCategory.get(icon.category) ?? []
    list.push(icon.name)
    iconsByCategory.set(icon.category, list)
  }

  for (const [category, names] of iconsByCategory.entries()) {
    lines.push(`- **${category}**: ${names.map((n) => `\`${n}\``).join(", ")}`)
  }
  lines.push("")

  return lines.join("\n")
}
