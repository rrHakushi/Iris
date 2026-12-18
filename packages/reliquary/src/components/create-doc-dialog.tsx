"use client"

import React, { useState } from "react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { toast } from "@NamelessLiberty/hephaestus"
import { RELIQUARY_CATEGORIES, RELIQUARY_VISIBILITIES, type ReliquaryCategory, type ReliquaryVisibility } from "@NamelessLiberty/shared"
import { Button, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@NamelessLiberty/hephaestus"
import { elysia } from "@/lib/elysia"
import { ReliquaryIconPicker } from "./icon-picker"
import { extractApiErrorMessage, type ReliquaryDocDetail } from "./reliquary-types"

export interface CreateDocDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated?: (doc: ReliquaryDocDetail) => void
}

export function CreateDocDialog({ open, onOpenChange, onCreated }: CreateDocDialogProps) {
  const t = useTranslations("reliquary.createDocDialog")
  const tCat = useTranslations("reliquary.categories")
  const tVis = useTranslations("reliquary.visibility")
  const tErr = useTranslations("reliquary.errors")
  const router = useRouter()

  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [icon, setIcon] = useState("IconBook")
  const [category, setCategory] = useState<ReliquaryCategory>("GUIDES")
  const [visibility, setVisibility] = useState<ReliquaryVisibility>("PUBLIC")
  const [tagsRaw, setTagsRaw] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return

    setSubmitting(true)
    try {
      const tags = tagsRaw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)

      const res = await elysia.reliquary.docs.post({
        title: title.trim(),
        description: description.trim() || null,
        icon: icon || "IconBook",
        category,
        visibility,
        tags,
      })

      if (res.error) {
        toast.error(extractApiErrorMessage(res.error, tErr("saveFailed")))
        return
      }

      const createdDoc = res.data?.doc as ReliquaryDocDetail | undefined
      toast.success(t("createdToast"))
      onOpenChange(false)
      setTitle("")
      setDescription("")
      setTagsRaw("")
      if (createdDoc) {
        onCreated?.(createdDoc)
        router.push(`/reliquary/${createdDoc.id}`)
      }
    } catch (err) {
      toast.error(extractApiErrorMessage(err, tErr("saveFailed")))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">{t("docTitle")}</label>
            <Input value={title} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setTitle(e.target.value)} required />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">{t("description")}</label>
            <Input value={description} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setDescription(e.target.value)} />
          </div>

          <div className="gap-3 sm:grid-cols-2 grid grid-cols-1">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">{t("category")}</label>
              <Select value={category} onValueChange={(k) => setCategory(k as ReliquaryCategory)}>
                <SelectTrigger className="w-full">
                  <SelectValue>{tCat(category)}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {RELIQUARY_CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {tCat(cat)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">{t("visibility")}</label>
              <Select value={visibility} onValueChange={(k) => setVisibility(k as ReliquaryVisibility)}>
                <SelectTrigger className="w-full">
                  <SelectValue>{tVis(visibility)}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {RELIQUARY_VISIBILITIES.map((vis) => (
                    <SelectItem key={vis} value={vis}>
                      {tVis(vis)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">{t("tags")}</label>
            <Input value={tagsRaw} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setTagsRaw(e.target.value)} />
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
