---
name: reliquary
description: Author, edit, validate, and render Reliquary v1 JSON AST pages and documentation books using packages/reliquary/src/reliquary/reliquary.tsx. Use this skill whenever working with Reliquary schemas, creating or updating Reliquary pages or books, looking up available Hephaestus components/props or icons for Reliquary, using $slot props, or debugging Reliquary rendering and editing.
---

# Reliquary

Guide for authoring, validating, and rendering Reliquary v1 JSON AST pages (`packages/reliquary/src/reliquary/reliquary.tsx`).

## Core Architecture

- **Renderer & In-Page Editor**: `Reliquary` (`packages/reliquary/src/reliquary/reliquary.tsx`) renders a `ReliquarySchema` v1 JSON AST by resolving each node's `type` against `@NamelessLiberty/hephaestus` via `resolveHephaestusComponent(node.type)`.
- **Book/Page Wrapper with Locks**: `ReliquaryDocView` (`packages/reliquary/src/components/reliquary-doc-view.tsx`) wraps `Reliquary` with optimistic/heartbeat edit locks (`30s` heartbeat, `sendBeacon` release on unload) and saves schemas to Elysia (`PUT /reliquary/docs/:docId/schema` for book overview, `PUT /reliquary/docs/:docId/pages/:pageId` for sub-pages).
- **Per-Book AI Guide**: Every Reliquary book has a default `/reliquary/:docId/ai-guide` page (and raw `.md` endpoint `GET /reliquary/docs/:docId/ai-guide.md`) generated from the live component and icon registries, which can be customized per book.

## Reliquary v1 JSON Schema

Defined in `packages/reliquary/src/reliquary/types.ts` and validated by `validateReliquarySchema` in `packages/reliquary/src/reliquary/ast-utils.ts`:

```json
{
  "version": 1,
  "meta": {
    "title": "Page Title",
    "description": "Optional short summary",
    "icon": "IconBook"
  },
  "root": {
    "type": "Grid",
    "props": { "columns": 1, "gap": "l" },
    "children": [
      { "type": "Header", "props": { "size": 1 }, "children": ["Page Title"] },
      { "type": "Text", "props": { "variant": "muted" }, "children": ["Intro text."] }
    ]
  }
}
```

### Schema Rules

1. `version` **must** be `1`.
2. `meta` is optional (`{ title?, description?, icon? }`). On sub-pages, `meta.title` syncs the page title on save.
3. `root` is a `ReliquaryNode` (`{ id?: string, type: string, props?: Record<string, ReliquaryPropValue>, children?: Array<ReliquaryNode | string | number> }`).
4. `children` elements can be nested `ReliquaryNode` objects, strings, or numbers.
5. **Only use registered component names** for `node.type`. Unknown types render an `Alert` with `"Unknown component: <type>"`.
6. **Always use default component values** unless explicitly asked or needed otherwise. Omit props that match the component's `defaultValue` in the registry to keep schemas clean.

### `$slot` Props (ReactNode Props)

When a component prop has `kind: "slot"` (accepts a ReactNode rather than a primitive), pass `{ "$slot": ReliquaryNode | ReliquaryNode[] }` in `props`. `resolveProps` (`packages/reliquary/src/reliquary/resolve-props.ts`) recursively renders `$slot` values (both direct objects and arrays of `$slot` objects) into React elements:

```json
{
  "type": "Tooltip",
  "props": {
    "content": { "$slot": { "type": "Text", "children": ["Helpful tooltip"] } }
  },
  "children": [
    { "type": "Button", "children": ["Hover me"] }
  ]
}
```

## Where to Find Available Components & Props

All components available to Reliquary are registered in **`COMPONENT_REGISTRY`** in:
- `packages/hephaestus/src/lib/component-registry.ts` (exported from `@NamelessLiberty/hephaestus`)

Helper exports:
- `COMPONENT_REGISTRY`: Full array of `ComponentRegistryEntry` objects.
- `COMPONENT_REGISTRY_MAP`: Lookup map by component `name`.
- `COMPONENT_CATEGORIES`: The 10 categories (`layout`, `typography`, `display`, `feedback`, `inputs`, `overlays`, `navigation`, `media`, `data`, `messaging`).
- `getComponentEntry(name)` / `resolveHephaestusComponent(name)`.

Each `ComponentRegistryEntry` describes:
- `name`: Exact string to use as `node.type` (e.g. `"Grid"`, `"Card"`, `"CodeBlock"`, `"Markdown"`).
- `acceptsChildren`: Whether `node.children` is supported.
- `textContent`: Whether plain string children are expected.
- `compoundParent` & `subcomponents`: Compound component hierarchy (e.g., `Card` -> `CardHeader`, `CardTitle`, `CardDescription`, `CardAction`, `CardContent`, `CardFooter`; `CodeBlock` -> `CodeBlockHeader`, `CodeBlockTitle`, `CodeBlockActions`, `CodeBlockCopyButton`, `CodeBlockContent`, `CodeBlockLine`, `CodeBlockFooter`; `Alert` -> `AlertHeader`, `AlertBody`, `AlertIcon`, `AlertControls`; `Tabs` -> `TabsList`, `TabsTrigger`, `TabsContent`).
- `props`: Array of `ComponentPropSchema` (`name`, `kind`: `string | number | boolean | enum | color | icon | slot | json`, `options`, `defaultValue`, `description`).
- `defaultProps` & `defaultChildren`: Used by `createNodeFromRegistry(type)` when inserting nodes in the visual builder.

When you need exact prop names, enum options, or subcomponent names, search or read `packages/hephaestus/src/lib/component-registry.ts` directly.

## Where to Find Available Icons

All icons are registered in **`ICON_REGISTRY`** in:
- `packages/hephaestus/src/icons/registry.tsx` (exported from `@NamelessLiberty/hephaestus/icons`)

Icon categories: `actions-ui`, `alerts-status`, `arrows-navigation`, `brands`, `editor-text`, `files-code`, `layout-panels`, `media-devices`, `users-social`.

- Pass icon names as strings (e.g. `"IconBook"`, `"IconFileText"`, `"IconCode"`, `"IconAlertCircle"`, `"IconSparkles"`).
- `LazyIcon` renders icons dynamically by `name` (used in `Reliquary` sidebar nodes and `kind: "icon"` component props).
- Standard book/page picker options are also listed in `RELIQUARY_ICON_OPTIONS` (`packages/reliquary/src/components/reliquary-types.ts`).

## Starter Templates & Patterns

Built-in templates live in `packages/reliquary/src/reliquary/templates.ts` (`RELIQUARY_TEMPLATES`: `"blank"`, `"guide"`, `"reference"`).

Common page root pattern:
- Root node: `Grid` with `props: { "columns": 1, "gap": "l" }`.
- Title: `Header` with `props: { "size": 1 }` and string child.
- Subtitle: `Text` with `props: { "variant": "muted" }`.
- Rich prose / tables / lists: `Markdown` with `props: { "content": "..." }` (`acceptsChildren: false`).
- Code snippets: `CodeBlock` -> `CodeBlockHeader` (`CodeBlockTitle`, `CodeBlockActions` -> `CodeBlockCopyButton`) + `CodeBlockContent` (`props: { "language": "typescript", "code": "..." }`).
- Callouts: `Alert` (`props: { "priority": "low" | "medium" | "high" }`) -> `AlertHeader` + `AlertBody`.
