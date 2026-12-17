"use client"

import React, { useMemo, useState } from "react"
import {
  Badge,
  Button,
  CopyButton,
  Markdown,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  toast,
} from "@NamelessLiberty/hephaestus"
import {
  IconCheck,
  IconCode,
  IconDownload,
  IconEdit,
  IconEye,
  IconRestore,
  IconSparkles,
  IconX,
} from "@NamelessLiberty/hephaestus/icons"
import { elysia } from "@/lib/elysia"
import { generateDefaultReliquaryAiGuideMarkdown } from "../reliquary/ai-guide"
import { extractApiErrorMessage, type ReliquaryDocDetail } from "./reliquary-types"
import { useTranslations } from "next-intl"

export interface ReliquaryAiGuideViewProps {
  doc: ReliquaryDocDetail
  onDocUpdated?: (nextDoc: ReliquaryDocDetail) => void
}

function toSafeFilename(title: string): string {
  const slug = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
  return `${slug || "reliquary-book"}.ai-guide.md`
}

export function ReliquaryAiGuideView({ doc, onDocUpdated }: ReliquaryAiGuideViewProps) {
  const tUi = useTranslations("reliquary.aiGuideView")
  const t = useTranslations("reliquary.aiGuideView")
  const defaultMarkdown = useMemo(
    () =>
      generateDefaultReliquaryAiGuideMarkdown({
        id: doc.id,
        title: doc.title,
        description: doc.description,
      }),
    [doc.id, doc.title, doc.description]
  )

  const isCustomized = doc.aiGuideMarkdown !== null && doc.aiGuideMarkdown !== undefined
  const activeMarkdown = doc.aiGuideMarkdown ?? defaultMarkdown

  const [viewMode, setViewMode] = useState<"rendered" | "raw">("rendered")
  const [isEditing, setIsEditing] = useState(false)
  const [draft, setDraft] = useState(activeMarkdown)
  const [saving, setSaving] = useState(false)

  const handleStartEdit = () => {
    setDraft(activeMarkdown)
    setIsEditing(true)
  }

  const handleCancelEdit = () => {
    setIsEditing(false)
    setDraft(activeMarkdown)
  }

  const handleSave = async (nextMarkdown: string | null) => {
    setSaving(true)
    try {
      const res = await elysia.reliquary.docs({ docId: doc.id })["ai-guide"].put({
        markdown: nextMarkdown,
      })

      if (res.error) {
        toast.error(extractApiErrorMessage(res.error, "Failed to save AI guide"))
        return
      }

      if (res.data?.doc) {
        const updated = res.data.doc as unknown as ReliquaryDocDetail
        onDocUpdated?.(updated)
        setIsEditing(false)
        toast.success(nextMarkdown === null ? "AI guide reset to default." : "AI guide saved.")
      }
    } catch (err) {
      toast.error(extractApiErrorMessage(err, "Failed to save AI guide"))
    } finally {
      setSaving(false)
    }
  }

  const handleDownload = () => {
    const blob = new Blob([activeMarkdown], { type: "text/markdown;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = toSafeFilename(doc.title)
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex items-center gap-2.5">
          <IconSparkles className="size-5 text-primary" />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-semibold">{t("title")}</h1>
              <Badge variant={isCustomized ? "primary" : "secondary"}>
                {isCustomized ? tUi("customized") : tUi("default")}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Markdown reference for AI assistants working with {doc.title} (Reliquary v1 JSON, components, props, and icons).
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isEditing && (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => setViewMode((m) => (m === "rendered" ? "raw" : "rendered"))}
              >
                {viewMode === "rendered" ? (
                  <>
                    <IconCode className="size-4" />
                    {tUi("rawMd")}
                  </>
                ) : (
                  <>
                    <IconEye className="size-4" />
                    {tUi("rendered")}
                  </>
                )}
              </Button>
              <CopyButton value={activeMarkdown} />
              <Button type="button" variant="outline" onClick={handleDownload}>
                <IconDownload className="size-4" />
                {tUi("downloadMd")}
              </Button>
              {doc.canEdit && (
                <Button type="button" variant="primary" onClick={handleStartEdit}>
                  <IconEdit className="size-4" />
                  {tUi("editGuide")}
                </Button>
              )}
            </>
          )}

          {isEditing && (
            <>
              {isCustomized && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={saving}
                  onClick={() => void handleSave(null)}
                >
                  <IconRestore className="size-4" />
                  {tUi("resetToDefault")}
                </Button>
              )}
              <Button type="button" variant="outline" disabled={saving} onClick={handleCancelEdit}>
                <IconX className="size-4" />
                {tUi("cancel")}
              </Button>
              <Button
                type="button"
                variant="primary"
                disabled={saving}
                onClick={() => void handleSave(draft)}
              >
                <IconCheck className="size-4" />
                {tUi("save")}
              </Button>
            </>
          )}
        </div>
      </div>

      {isEditing ? (
        <Tabs defaultValue="write">
          <TabsList>
            <TabsTrigger value="write">{t("editMarkdown")}</TabsTrigger>
            <TabsTrigger value="preview">{t("preview")}</TabsTrigger>
          </TabsList>
          <TabsContent value="write" className="pt-3">
            <Textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={26}
              spellCheck={false}
              className="font-mono text-xs"
            />
          </TabsContent>
          <TabsContent value="preview" className="pt-3">
            <div className="rounded-lg border border-border p-5">
              <Markdown content={draft} />
            </div>
          </TabsContent>
        </Tabs>
      ) : viewMode === "raw" ? (
        <pre className="overflow-x-auto rounded-lg border border-border bg-muted/40 p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap">
          {activeMarkdown}
        </pre>
      ) : (
        <div className="rounded-lg border border-border p-6">
          <Markdown content={activeMarkdown} />
        </div>
      )}
    </div>
  )
}
