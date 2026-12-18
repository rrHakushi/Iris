"use client"

import * as React from "react"
import Link from "next/link"
import { IconAlertTriangle, IconFileCode, IconRoute, IconSearch } from "@NamelessLiberty/hephaestus/icons"
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, Input } from "@NamelessLiberty/hephaestus"
import { useTranslations } from "next-intl"

export interface IrisDocManifestEntry {
  slug: string
  title: string
  description: string
  role: string
  pathname: string
  relPath: string
  methods: string[]
  routePaths: string[]
  errorCount: number
}

interface DocsDirectoryProps {
  entries: IrisDocManifestEntry[]
}

const METHOD_BADGE_CLASS: Record<string, string> = {
  GET: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  POST: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
  PUT: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  PATCH: "bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30",
  DELETE: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
}

export function DocsDirectory({ entries }: DocsDirectoryProps) {
  const t = useTranslations("reliquary.docsDirectory")
  const [query, setQuery] = React.useState("")
  const [roleFilter, setRoleFilter] = React.useState<string>("ALL")

  const roles = React.useMemo(() => {
    const set = new Set(entries.map((e) => e.role))
    return ["ALL", ...Array.from(set).sort()]
  }, [entries])

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    return entries.filter((entry) => {
      if (roleFilter !== "ALL" && entry.role !== roleFilter) return false
      if (!q) return true
      return entry.title.toLowerCase().includes(q) || entry.pathname.toLowerCase().includes(q) || entry.relPath.toLowerCase().includes(q) || entry.routePaths.some((p) => p.toLowerCase().includes(q))
    })
  }, [entries, query, roleFilter])

  return (
    <div className="space-y-6">
      <div className="gap-3 sm:flex-row sm:items-center sm:justify-between flex flex-col">
        <div className="relative flex-1">
          <IconSearch className="start-3 size-4 pointer-events-none absolute top-1/2 -translate-y-1/2 text-grey-vibrant" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("filterPlaceholder")} className="ps-9" />
        </div>
        <div className="gap-1.5 flex flex-wrap">
          {roles.map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => setRoleFilter(role)}
              className={`px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors ${
                roleFilter === role ? "border-primary text-primary-vibrant-foreground bg-primary-vibrant" : "border-border bg-surface text-grey-vibrant hover:text-foreground"
              }`}
            >
              {role === "ALL" ? `All (${entries.length})` : role}
            </button>
          ))}
        </div>
      </div>

      <div className="gap-4 md:grid-cols-2 grid grid-cols-1">
        {filtered.map((entry) => {
          const isRoute = entry.routePaths.length > 0
          return (
            <Link key={entry.slug} href={`/docs/${entry.slug}`} className="group block [contain-intrinsic-size:auto_180px] [content-visibility:auto]">
              <Card className="rounded-2xl group-hover:border-primary/50 h-full transition-colors">
                <CardHeader className="space-y-2">
                  <div className="gap-2 flex items-start justify-between">
                    <div className="gap-2 flex items-center text-start">
                      {isRoute ? <IconRoute className="size-4 shrink-0 text-primary-vibrant" /> : <IconFileCode className="size-4 shrink-0 text-grey-vibrant" />}
                      <CardTitle className="text-base leading-snug text-start">{entry.title}</CardTitle>
                    </div>
                    <Badge variant="secondary" className="shrink-0 font-mono text-[11px]">
                      {entry.role}
                    </Badge>
                  </div>
                  <CardDescription className="text-xs line-clamp-2 text-start">{entry.description}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2 pt-0">
                  <div className="gap-1.5 flex flex-wrap items-center">
                    {entry.methods.map((m) => (
                      <Badge key={m} variant="outline" className={`font-mono text-[11px] ${METHOD_BADGE_CLASS[m] ?? ""}`}>
                        {m}
                      </Badge>
                    ))}
                    <code className="rounded px-2 py-0.5 truncate bg-accent font-mono text-[11px] text-foreground">{entry.pathname}</code>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-grey-vibrant">
                    <span className="truncate font-mono">{entry.relPath}</span>
                    {entry.errorCount > 0 && (
                      <span className="ms-2 gap-1 flex shrink-0 items-center text-negative-vibrant">
                        <IconAlertTriangle className="size-3.5" />
                        {entry.errorCount} error{entry.errorCount === 1 ? "" : "s"}
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
