"use client"

import React, { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { toast } from "@NamelessLiberty/hephaestus"
import type { ReliquarySidebarNode } from "@NamelessLiberty/shared"
import { Button, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@NamelessLiberty/hephaestus"
import { elysia } from "@/lib/elysia"
import { ReliquaryIconPicker } from "./icon-picker"
import { extractApiErrorMessage, flattenSidebarNodeOptions, type ReliquaryDocDetail } from "./reliquary-types"

export interface AddPageDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  doc: ReliquaryDocDetail
  onDocUpdated: (nextDoc: ReliquaryDocDetail) => void
}

const ROOT_VALUE = "__ROOT__"

export function AddPageDialog({ open, onOpenChange, doc, onDocUpdated }: AddPageDialogProps) {
  const t = useTranslations("reliquary.addPageDialog")
  const tErr = useTranslations("reliquary.errors")
  const router = useRouter()

  const [title, setTitle] = useState("")
  const [icon, setIcon] = useState("IconFileText")
  const [parentNodeId, setParentNodeId] = useState<string>(ROOT_VALUE)
  const [submitting, setSubmitting] = useState(false)

  const parentOptions = useMemo(() => flattenSidebarNodeOptions(doc.sidebarConfig, 4), [doc.sidebarConfig])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return

    setSubmitting(true)
    try {
      const res = await elysia.reliquary.docs({ docId: doc.id }).pages.post({
        title: title.trim(),
        icon: icon || "IconFileText",
        parentNodeId: parentNodeId === ROOT_VALUE ? null : parentNodeId,
      })

      if (res.error) {
        toast.error(extractApiErrorMessage(res.error, tErr("saveFailed")))
        return
      }

      if (res.data) {
        onDocUpdated({
          ...doc,
          sidebarConfig: res.data.sidebarConfig as ReliquarySidebarNode[],
          pageIds: res.data.pageIds,
        })
        toast.success(t("createdToast"))
        onOpenChange(false)
        setTitle("")
        setParentNodeId(ROOT_VALUE)
        router.push(`/reliquary/${doc.id}/${res.data.page.id}`)
      }
    } catch (err) {
      toast.error(extractApiErrorMessage(err, tErr("saveFailed")))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">{t("pageTitle")}</label>
            <Input value={title} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setTitle(e.target.value)} placeholder={t("pageTitlePlaceholder")} required />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">{t("parentNode")}</label>
            <Select value={parentNodeId} onValueChange={(k) => setParentNodeId(String(k))}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder={t("rootLevel")} />
              </SelectTrigger>
              <SelectContent className="w-72">
                <SelectItem value={ROOT_VALUE}>{t("rootLevel")}</SelectItem>
                {parentOptions.map((opt) => (
                  <SelectItem key={opt.id} value={opt.id}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">{t("icon")}</label>
            <ReliquaryIconPicker value={icon} onChange={setIcon} placeholder={t("searchIcons")} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={submitting || !title.trim()}>
              {t("create")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
