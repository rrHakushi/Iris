"use client"

import React, { useCallback, useEffect, useState } from "react"
import { Button } from "@NamelessLiberty/hephaestus"
import { Input } from "@NamelessLiberty/hephaestus"
import { Label } from "@NamelessLiberty/hephaestus"
import { Switch } from "@NamelessLiberty/hephaestus"
import { Textarea } from "@NamelessLiberty/hephaestus"
import { Badge } from "@NamelessLiberty/hephaestus"
import { Card, CardContent, CardHeader, CardTitle } from "@NamelessLiberty/hephaestus"
import { Dialog, DialogHeader, DialogTitle, DialogFooter } from "@NamelessLiberty/hephaestus"
import { ScrollContainer } from "@NamelessLiberty/hephaestus"
import { Spinner } from "@NamelessLiberty/hephaestus"
import { IconCopy, IconEdit, IconFileImport, IconPlus, IconTrash } from "@NamelessLiberty/hephaestus/icons"
import { servarrRequest, type ServarrApp } from "../servarr-client"
import { ServarrProviderModal, ServarrSchemaFields } from "../servarr-schema-form"
import { useTranslations } from "next-intl"

export function ServarrSettingsFormats({ app }: { app: ServarrApp }) {
  const t = useTranslations("borealis.servarr")
  const [formats, setFormats] = useState<any[]>([])
  const [cfSchema, setCfSchema] = useState<any[]>([])
  const [autoTags, setAutoTags] = useState<any[]>([])
  const [atSchema, setAtSchema] = useState<any[]>([])
  const [editingCf, setEditingCf] = useState<any | null>(null)
  const [importOpen, setImportOpen] = useState(false)
  const [importJson, setImportJson] = useState("")
  const [importErr, setImportErr] = useState<string | null>(null)
  const [atModalItem, setAtModalItem] = useState<any | null | undefined>(undefined)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    const [cf, cfs, at, ats] = await Promise.all([
      servarrRequest<any[]>(app, "rules/customformat"),
      servarrRequest<any[]>(app, "rules/customformat/schema"),
      servarrRequest<any[]>(app, "providers/autotagging"),
      servarrRequest<any[]>(app, "providers/autotagging/schema"),
    ])
    if (cf.success && Array.isArray(cf.data)) setFormats(cf.data)
    if (cfs.success && Array.isArray(cfs.data)) setCfSchema(cfs.data)
    if (at.success && Array.isArray(at.data)) setAutoTags(at.data)
    if (ats.success && Array.isArray(ats.data)) setAtSchema(ats.data)
    setLoading(false)
  }, [app])

  useEffect(() => {
    void load()
  }, [load])

  const handleSaveCf = async () => {
    if (!editingCf) return
    const isEdit = Boolean(editingCf.id)
    await servarrRequest(app, isEdit ? `rules/customformat/${editingCf.id}` : "rules/customformat", {
      method: isEdit ? "PUT" : "POST",
      body: JSON.stringify(editingCf),
    })
    setEditingCf(null)
    await load()
  }

  const handleImportJson = async () => {
    setImportErr(null)
    try {
      const parsed = JSON.parse(importJson)
      const list = Array.isArray(parsed) ? parsed : [parsed]
      for (const cf of list) {
        const { id: _ignore, ...rest } = cf
        await servarrRequest(app, "rules/customformat", {
          method: "POST",
          body: JSON.stringify(rest),
        })
      }
      setImportOpen(false)
      setImportJson("")
      await load()
    } catch (err: any) {
      setImportErr(err?.message || "Invalid Custom Format JSON")
    }
  }

  if (loading) {
    return (
      <div className="h-48 flex items-center justify-center">
        <Spinner className="size-6" />
      </div>
    )
  }

  return (
    <div className="space-y-6 text-start">
      <Card className="border-zinc-800 bg-zinc-900/50">
        <CardHeader className="gap-2 flex flex-row flex-wrap items-center justify-between">
          <CardTitle className="text-sm text-zinc-200">{t("customFormats")}</CardTitle>
          <div className="gap-2 flex items-center">
            <Button size="xs" variant="outline" onClick={() => setImportOpen(true)} className="gap-1">
              <IconFileImport className="size-3.5" />
              Import JSON
            </Button>
            <Button
              size="xs"
              onClick={() =>
                setEditingCf({
                  name: "New Custom Format",
                  includeCustomFormatWhenRenaming: false,
                  specifications: [],
                })
              }
              className="gap-1"
            >
              <IconPlus className="size-3.5" />
              Add Custom Format
            </Button>
          </div>
        </CardHeader>
        <CardContent className="gap-2 sm:grid-cols-2 grid grid-cols-1">
          {formats.map((cf) => (
            <div key={cf.id} className="rounded-xl border-zinc-800 bg-zinc-950/60 p-3 text-xs flex items-center justify-between border">
              <div>
                <div className="font-semibold text-zinc-100">{cf.name}</div>
                <div className="text-zinc-400">{cf.specifications?.length ?? 0} conditions</div>
              </div>
              <div className="gap-1 flex items-center">
                <Button size="xs" variant="ghost" onClick={() => navigator.clipboard?.writeText(JSON.stringify(cf, null, 2))} aria-label={t("copyJson")}>
                  <IconCopy className="size-3.5" />
                </Button>
                <Button size="xs" variant="ghost" onClick={() => setEditingCf(structuredClone(cf))}>
                  <IconEdit className="size-3.5" />
                </Button>
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={() =>
                    servarrRequest(app, `rules/customformat/${cf.id}`, {
                      method: "DELETE",
                    }).then(load)
                  }
                >
                  <IconTrash className="size-3.5 text-red-400" />
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="border-zinc-800 bg-zinc-900/50">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-sm text-zinc-200">{t("autoTagging")}</CardTitle>
          <Button size="xs" onClick={() => setAtModalItem(null)} className="gap-1">
            <IconPlus className="size-3.5" />
            Add Auto Tag
          </Button>
        </CardHeader>
        <CardContent className="space-y-2">
          {autoTags.map((at) => (
            <div key={at.id} className="rounded-xl border-zinc-800 bg-zinc-950/60 p-3 text-xs flex items-center justify-between border">
              <div>
                <div className="font-semibold text-zinc-100">{at.name}</div>
                <div className="text-zinc-400">
                  {at.specifications?.length ?? 0} specs · {at.removeTagsAutomatically ? "Auto-removes" : "Keep tags"}
                </div>
              </div>
              <div className="gap-1 flex items-center">
                <Button size="xs" variant="ghost" onClick={() => setAtModalItem(at)}>
                  <IconEdit className="size-3.5" />
                </Button>
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={() =>
                    servarrRequest(app, `providers/autotagging/${at.id}`, {
                      method: "DELETE",
                    }).then(load)
                  }
                >
                  <IconTrash className="size-3.5 text-red-400" />
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Dialog open={Boolean(editingCf)} onOpenChange={(o) => !o && setEditingCf(null)} className="max-w-2xl border-zinc-800 bg-zinc-950 p-6 text-zinc-100">
        <DialogHeader>
          <DialogTitle className="text-start">{editingCf?.id ? `Edit ${editingCf.name}` : "New Custom Format"}</DialogTitle>
        </DialogHeader>
        {editingCf && (
          <ScrollContainer className="pe-2 max-h-[65vh]">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs">{t("name")}</Label>
                <Input value={editingCf.name ?? ""} onChange={(e) => setEditingCf((p: any) => ({ ...p, name: e.target.value }))} className="border-zinc-800 bg-zinc-900" />
              </div>
              <div className="rounded-xl border-zinc-800 bg-zinc-900/40 p-3 flex items-center justify-between border">
                <Label className="text-xs">{t("includeWhenRenaming")}</Label>
                <Switch
                  checked={Boolean(editingCf.includeCustomFormatWhenRenaming)}
                  onChange={(v) =>
                    setEditingCf((p: any) => ({
                      ...p,
                      includeCustomFormatWhenRenaming: v,
                    }))
                  }
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs">{t("conditions")}</Label>
                  <div className="gap-1 flex flex-wrap">
                    {cfSchema.map((spec) => (
                      <Button
                        key={spec.implementation}
                        size="xs"
                        variant="outline"
                        onClick={() =>
                          setEditingCf((p: any) => ({
                            ...p,
                            specifications: [
                              ...(p.specifications ?? []),
                              {
                                ...structuredClone(spec),
                                name: spec.implementationName || spec.implementation,
                                negate: false,
                                required: false,
                              },
                            ],
                          }))
                        }
                      >
                        + {spec.implementationName || spec.implementation}
                      </Button>
                    ))}
                  </div>
                </div>

                {(editingCf.specifications ?? []).map((spec: any, idx: number) => (
                  <div key={idx} className="space-y-3 rounded-xl border-zinc-800 bg-zinc-900/50 p-3 border">
                    <div className="flex items-center justify-between">
                      <Badge>{spec.implementationName || spec.implementation}</Badge>
                      <Button
                        size="xs"
                        variant="ghost"
                        onClick={() =>
                          setEditingCf((p: any) => ({
                            ...p,
                            specifications: p.specifications.filter((_: any, i: number) => i !== idx),
                          }))
                        }
                      >
                        <IconTrash className="size-3.5 text-red-400" />
                      </Button>
                    </div>
                    <Input
                      value={spec.name ?? ""}
                      onChange={(e) =>
                        setEditingCf((p: any) => ({
                          ...p,
                          specifications: p.specifications.map((s: any, i: number) => (i === idx ? { ...s, name: e.target.value } : s)),
                        }))
                      }
                      placeholder={t("conditionNamePlaceholder")}
                      className="border-zinc-800 bg-zinc-950"
                    />
                    <div className="gap-4 flex">
                      <div className="gap-2 flex items-center">
                        <Switch
                          checked={Boolean(spec.negate)}
                          onChange={(v) =>
                            setEditingCf((p: any) => ({
                              ...p,
                              specifications: p.specifications.map((s: any, i: number) => (i === idx ? { ...s, negate: v } : s)),
                            }))
                          }
                        />
                        <Label className="text-xs">{t("negate")}</Label>
                      </div>
                      <div className="gap-2 flex items-center">
                        <Switch
                          checked={Boolean(spec.required)}
                          onChange={(v) =>
                            setEditingCf((p: any) => ({
                              ...p,
                              specifications: p.specifications.map((s: any, i: number) => (i === idx ? { ...s, required: v } : s)),
                            }))
                          }
                        />
                        <Label className="text-xs">{t("required")}</Label>
                      </div>
                    </div>
                    {Array.isArray(spec.fields) && (
                      <ServarrSchemaFields
                        app={app}
                        fields={spec.fields}
                        onChange={(fieldName, val) =>
                          setEditingCf((p: any) => ({
                            ...p,
                            specifications: p.specifications.map((s: any, i: number) =>
                              i === idx
                                ? {
                                    ...s,
                                    fields: s.fields.map((f: any) => (f.name === fieldName ? { ...f, value: val } : f)),
                                  }
                                : s
                            ),
                          }))
                        }
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </ScrollContainer>
        )}
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => setEditingCf(null)}>
            Cancel
          </Button>
          <Button onClick={handleSaveCf}>{t("saveCustomFormat")}</Button>
        </DialogFooter>
      </Dialog>

      <Dialog open={importOpen} onOpenChange={setImportOpen} className="max-w-lg border-zinc-800 bg-zinc-950 p-6 text-zinc-100">
        <DialogHeader>
          <DialogTitle className="text-start">Import Custom Format JSON (TRaSH Guides compatible)</DialogTitle>
        </DialogHeader>
        <Textarea rows={10} value={importJson} onChange={(e) => setImportJson(e.target.value)} placeholder='{"name": "WEB Tier 01", "specifications": [...]}' className="border-zinc-800 bg-zinc-900 text-xs font-mono" />
        {importErr && <p className="text-xs text-red-400">{importErr}</p>}
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => setImportOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleImportJson}>{t("import")}</Button>
        </DialogFooter>
      </Dialog>

      <ServarrProviderModal
        open={atModalItem !== undefined}
        onClose={() => setAtModalItem(undefined)}
        app={app}
        resource="autotagging"
        title={atModalItem ? `Edit ${atModalItem.name}` : "Add Auto Tagging Rule"}
        initialItem={atModalItem}
        schemas={atSchema}
        onSaved={load}
      />
    </div>
  )
}
