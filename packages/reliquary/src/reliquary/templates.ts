import type { ReliquarySchema } from "./types"

export interface ReliquaryTemplate {
  id: string
  name: string
  description: string
  schema: ReliquarySchema
}

export const RELIQUARY_TEMPLATES: ReliquaryTemplate[] = [
  {
    id: "blank",
    name: "Blank Page",
    description: "Minimal Grid with Header and Text",
    schema: {
      version: 1,
      meta: { title: "Untitled Page" },
      root: {
        type: "Grid",
        props: { columns: 1, gap: "m" },
        children: [
          { type: "Header", props: { size: 1 }, children: ["Untitled Page"] },
          { type: "Text", props: { variant: "muted" }, children: ["Start writing your page content."] },
        ],
      },
    },
  },
  {
    id: "guide",
    name: "Documentation Guide",
    description: "Header, alert callout, code block, and feature cards",
    schema: {
      version: 1,
      meta: { title: "Getting Started", description: "Quickstart guide and examples" },
      root: {
        type: "Grid",
        props: { columns: 1, gap: "l" },
        children: [
          { type: "Header", props: { size: 1 }, children: ["Getting Started"] },
          {
            type: "Text",
            props: { variant: "muted" },
            children: ["Learn how to configure and use this module in minutes."],
          },
          { type: "Separator" },
          {
            type: "Alert",
            props: { priority: "low" },
            children: [
              { type: "AlertHeader", children: ["Quick Tip"] },
              { type: "AlertBody", children: ["Use the floating edit button in the top-right corner to customize this page."] },
            ],
          },
          {
            type: "CodeBlock",
            children: [
              {
                type: "CodeBlockHeader",
                children: [
                  { type: "CodeBlockTitle", children: ["install.sh"] },
                  {
                    type: "CodeBlockActions",
                    children: [{ type: "CodeBlockCopyButton", props: { value: "bun install" } }],
                  },
                ],
              },
              {
                type: "CodeBlockContent",
                props: { language: "bash", code: "bun install" },
              },
            ],
          },
          {
            type: "Card",
            children: [
              {
                type: "CardHeader",
                children: [
                  { type: "CardTitle", children: ["Next Steps"] },
                  { type: "CardDescription", children: ["Explore core concepts and APIs."] },
                ],
              },
              {
                type: "CardContent",
                children: [{ type: "Text", children: ["Add more sections or components as needed."] }],
              },
            ],
          },
        ],
      },
    },
  },
  {
    id: "reference",
    name: "API Reference",
    description: "Tabbed reference layout with Markdown and Badges",
    schema: {
      version: 1,
      meta: { title: "API Reference", description: "Endpoints, parameters, and responses" },
      root: {
        type: "Grid",
        props: { columns: 1, gap: "l" },
        children: [
          { type: "Header", props: { size: 1 }, children: ["API Reference"] },
          { type: "Badge", props: { variant: "primary" }, children: ["v1.0"] },
          {
            type: "Tabs",
            props: { defaultValue: "overview" },
            children: [
              {
                type: "TabsList",
                children: [
                  { type: "TabsTrigger", props: { value: "overview" }, children: ["Overview"] },
                  { type: "TabsTrigger", props: { value: "examples" }, children: ["Examples"] },
                ],
              },
              {
                type: "TabsContent",
                props: { value: "overview" },
                children: [
                  {
                    type: "Markdown",
                    props: {
                      content: "### Authentication\n\nPass a valid session cookie or bearer token with every request.",
                    },
                  },
                ],
              },
              {
                type: "TabsContent",
                props: { value: "examples" },
                children: [
                  {
                    type: "CodeBlock",
                    children: [
                      {
                        type: "CodeBlockHeader",
                        children: [{ type: "CodeBlockTitle", children: ["request.ts"] }],
                      },
                      {
                        type: "CodeBlockContent",
                        props: {
                          language: "typescript",
                          code: "const res = await fetch('/api/health')\nconsole.log(await res.json())",
                        },
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    },
  },
]
