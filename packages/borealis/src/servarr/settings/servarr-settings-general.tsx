"use client"

import React, { useCallback, useEffect, useState } from "react"
import { Button } from "@NamelessLiberty/hephaestus"
import { Input } from "@NamelessLiberty/hephaestus"
import { Label } from "@NamelessLiberty/hephaestus"
import { Switch } from "@NamelessLiberty/hephaestus"
import { Badge } from "@NamelessLiberty/hephaestus"
import { Card, CardContent, CardHeader, CardTitle } from "@NamelessLiberty/hephaestus"
import { Spinner } from "@NamelessLiberty/hephaestus"
import { IconCopy, IconPlus, IconTrash } from "@NamelessLiberty/hephaestus/icons"
import { servarrRequest, type ServarrApp } from "../servarr-client"
import { useTranslations } from "next-intl"

export function ServarrSettingsTags({ app }: { app: ServarrApp }) {
  const tUi = useTranslations("borealis.servarr")
  const [tags, setTags] = useState<any[]>([])
  const [newTag, setNewTag] = useState("")
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    const res = await servarrRequest<any[]>(app, "tags/detail")
    if (res.success && Array.isArray(res.data)) setTags(res.data)
    setLoading(false)
  }, [app])

  useEffect(() => {
    void load()
  }, [load])

  const handleAdd = async () => {
    if (!newTag.trim()) return
    await servarrRequest(app, "rules/tag", {
      method: "POST",
      body: JSON.stringify({ label: newTag.trim() }),
    })
    setNewTag("")
    await load()
  }

  if (loading) {
    return (
      <div className="h-48 flex items-center justify-center">
        <Spinner className="size-6" />
      </div>
    )
  }

  return (
    <Card className="border-zinc-800 bg-zinc-900/50 text-start">
      <CardHeader>
        <CardTitle className="text-sm text-zinc-200">{tUi("tagsAndUsage")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="gap-2 flex">
          <Input value={newTag} onChange={(e) => setNewTag(e.target.value)} placeholder={tUi("newTagPlaceholder")} className="max-w-xs border-zinc-800 bg-zinc-950" />
          <Button onClick={handleAdd} className="gap-1.5">
            <IconPlus className="size-4" />
            Add Tag
          </Button>
        </div>

        <div className="gap-2 sm:grid-cols-2 lg:grid-cols-3 grid grid-cols-1">
          {tags.map((t) => {
            const mediaCount = t.movieIds?.length ?? t.seriesIds?.length ?? 0
            return (
              <div key={t.id} className="rounded-xl border-zinc-800 bg-zinc-950/60 p-3 text-xs flex items-center justify-between border">
                <div>
                  <div className="font-semibold text-zinc-100">{t.label}</div>
                  <div className="text-zinc-400">
                    {mediaCount} items · {t.indexerIds?.length ?? 0} indexers
                  </div>
                </div>
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={() =>
                    servarrRequest(app, `rules/tag/${t.id}`, {
                      method: "DELETE",
                    }).then(load)
                  }
                >
                  <IconTrash className="size-3.5 text-red-400" />
                </Button>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}

export function ServarrSettingsConfigForm({ app, section, title }: { app: ServarrApp; section: "general" | "ui"; title: string }) {
  const tUi = useTranslations("borealis.servarr")
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const res = await servarrRequest(app, `config/${section}`)
    if (res.success) setData(res.data)
    setLoading(false)
  }, [app, section])

  useEffect(() => {
    void load()
  }, [load])

  const handleSave = async () => {
    if (!data) return
    setSaving(true)
    await servarrRequest(app, `config/${section}`, {
      method: "PUT",
      body: JSON.stringify(data),
    })
    setSaving(false)
    await load()
  }

  if (loading || !data) {
    return (
      <div className="h-48 flex items-center justify-center">
        <Spinner className="size-6" />
      </div>
    )
  }

  const keys = Object.keys(data).filter((k) => k !== "id")

  return (
    <Card className="border-zinc-800 bg-zinc-900/50 text-start">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-sm text-zinc-200">{title}</CardTitle>
        <Button size="xs" disabled={saving} onClick={handleSave}>
          {saving && <Spinner className="me-1.5 size-3.5" />}
          Save Settings
        </Button>
      </CardHeader>
      <CardContent className="gap-3 sm:grid-cols-2 grid grid-cols-1">
        {keys.map((key) => {
          const val = data[key]
          if (typeof val === "boolean") {
            return (
              <div key={key} className="rounded-xl border-zinc-800 bg-zinc-950/60 p-2.5 flex items-center justify-between border">
                <Label className="text-xs capitalize">{key.replace(/([A-Z])/g, " $1")}</Label>
                <Switch checked={val} onChange={(v) => setData((p: any) => ({ ...p, [key]: v }))} />
              </div>
            )
          }
          const isApiKey = key.toLowerCase() === "apikey"
          return (
            <div key={key} className="space-y-1">
              <div className="flex items-center justify-between">
                <Label className="text-xs capitalize">{key.replace(/([A-Z])/g, " $1")}</Label>
                {isApiKey && <Badge variant="outline">{tUi("secret")}</Badge>}
              </div>
              <div className="gap-1.5 flex">
                <Input
                  type={typeof val === "number" ? "number" : key.toLowerCase().includes("password") || key.toLowerCase().includes("secret") ? "password" : "text"}
                  value={val === null || val === undefined ? "" : String(val)}
                  onChange={(e) =>
                    setData((p: any) => ({
                      ...p,
                      [key]: typeof val === "number" ? Number(e.target.value) : e.target.value,
                    }))
                  }
                  className="border-zinc-800 bg-zinc-950 text-xs flex-1"
                />
                {isApiKey && (
                  <Button size="s" variant="outline" onClick={() => navigator.clipboard?.writeText(String(val))}>
                    <IconCopy className="size-4" />
                  </Button>
                )}
              </div>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
