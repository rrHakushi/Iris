"use client"

import React, { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { toast } from "@NamelessLiberty/hephaestus"
import type { CollaboratorRole } from "@NamelessLiberty/db"
import { RELIQUARY_CATEGORIES, RELIQUARY_VISIBILITIES, type ReliquaryCategory, type ReliquaryVisibility } from "@NamelessLiberty/shared"
import { IconSearch, IconTrash, IconUserPlus } from "@NamelessLiberty/hephaestus/icons"
import { Badge, Button, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Tabs, TabsContent, TabsList, TabsTrigger } from "@NamelessLiberty/hephaestus"
import { elysia } from "@/lib/elysia"
import { ReliquaryIconPicker } from "./icon-picker"
import { extractApiErrorMessage, type ReliquaryCollaboratorItem, type ReliquaryDocDetail, type ReliquaryUserPreview } from "./reliquary-types"

export interface DocSettingsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  doc: ReliquaryDocDetail
  onDocUpdated: (nextDoc: ReliquaryDocDetail) => void
}

export function DocSettingsDialog({ open, onOpenChange, doc, onDocUpdated }: DocSettingsDialogProps) {
  const t = useTranslations("reliquary.settingsDialog")
  const tMeta = useTranslations("reliquary.createDocDialog")
  const tCat = useTranslations("reliquary.categories")
  const tVis = useTranslations("reliquary.visibility")
  const tErr = useTranslations("reliquary.errors")
  const router = useRouter()

  const [tab, setTab] = useState("general")
  const [title, setTitle] = useState(doc.title)
  const [description, setDescription] = useState(doc.description ?? "")
  const [icon, setIcon] = useState(doc.icon ?? "IconBook")
  const [category, setCategory] = useState<ReliquaryCategory>(doc.category)
  const [visibility, setVisibility] = useState<ReliquaryVisibility>(doc.visibility)
  const [tagsRaw, setTagsRaw] = useState(doc.tags.join(", "))
  const [saving, setSaving] = useState(false)

  const [collaborators, setCollaborators] = useState<ReliquaryCollaboratorItem[]>(doc.collaborators ?? [])
  const [userQuery, setUserQuery] = useState("")
  const [searchResults, setSearchResults] = useState<ReliquaryUserPreview[]>([])
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    if (!open) return
    setTitle(doc.title)
    setDescription(doc.description ?? "")
    setIcon(doc.icon ?? "IconBook")
    setCategory(doc.category)
    setVisibility(doc.visibility)
    setTagsRaw(doc.tags.join(", "))
    setCollaborators(doc.collaborators ?? [])
    setConfirmDelete(false)

    elysia.reliquary
      .docs({ docId: doc.id })
      .collaborators.get()
      .then((res) => {
        if (res.data?.collaborators) {
          setCollaborators(res.data.collaborators as ReliquaryCollaboratorItem[])
        }
      })
      .catch(() => {})
  }, [open, doc])

  useEffect(() => {
    if (!open || !userQuery.trim()) {
      setSearchResults([])
      return
    }
    const timer = setTimeout(async () => {
      try {
        const res = await elysia.reliquary.users.search.get({
          query: { q: userQuery.trim() },
        })
        if (res.data?.users) {
          setSearchResults(res.data.users as ReliquaryUserPreview[])
        }
      } catch {
        setSearchResults([])
      }
    }, 250)
    return () => clearTimeout(timer)
  }, [open, userQuery])

  const handleSaveMeta = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return

    setSaving(true)
    try {
      const tags = tagsRaw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)

      const res = await elysia.reliquary.docs({ docId: doc.id }).patch({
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

      if (res.data?.doc) {
        onDocUpdated(res.data.doc as unknown as ReliquaryDocDetail)
        toast.success(t("savedToast"))
        onOpenChange(false)
      }
    } catch (err) {
      toast.error(extractApiErrorMessage(err, tErr("saveFailed")))
    } finally {
      setSaving(false)
    }
  }

  const handleUpsertCollaborator = async (targetUserId: string, role: CollaboratorRole) => {
    try {
      const res = await elysia.reliquary.docs({ docId: doc.id }).collaborators.post({ userId: targetUserId, role })

      if (res.error) {
        toast.error(extractApiErrorMessage(res.error, tErr("saveFailed")))
        return
      }

      if (res.data?.collaborator) {
        const item = res.data.collaborator as ReliquaryCollaboratorItem
        setCollaborators((prev) => {
          const exists = prev.some((c) => c.userId === item.userId)
          return exists ? prev.map((c) => (c.userId === item.userId ? item : c)) : [...prev, item]
        })
        setUserQuery("")
        setSearchResults([])
      }
    } catch (err) {
      toast.error(extractApiErrorMessage(err, tErr("saveFailed")))
    }
  }

  const handleRemoveCollaborator = async (targetUserId: string) => {
    try {
      const res = await elysia.reliquary.docs({ docId: doc.id }).collaborators({ userId: targetUserId }).delete()

      if (res.error) {
        toast.error(extractApiErrorMessage(res.error, tErr("saveFailed")))
        return
      }

      setCollaborators((prev) => prev.filter((c) => c.userId !== targetUserId))
    } catch (err) {
      toast.error(extractApiErrorMessage(err, tErr("saveFailed")))
    }
  }

  const handleDeleteDoc = async () => {
    setSaving(true)
    try {
      const res = await elysia.reliquary.docs({ docId: doc.id }).delete()
      if (res.error) {
        toast.error(extractApiErrorMessage(res.error, tErr("saveFailed")))
        return
      }
      onOpenChange(false)
      router.push("/reliquary")
    } catch (err) {
      toast.error(extractApiErrorMessage(err, tErr("saveFailed")))
    } finally {
      setSaving(false)
    }
  }

  const existingIds = new Set([doc.creatorId, ...collaborators.map((c) => c.userId)])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
        </DialogHeader>

        <Tabs value={tab} onValueChange={(k) => setTab(String(k))} className="w-full">
          <TabsList className="w-full">
            <TabsTrigger value="general" className="text-xs flex-1 cursor-pointer">
              {t("generalTab")}
            </TabsTrigger>
            <TabsTrigger value="collaborators" className="text-xs flex-1 cursor-pointer">
              {t("collaboratorsTab")}
            </TabsTrigger>
            <TabsTrigger value="danger" className="text-xs flex-1 cursor-pointer">
              {t("dangerTab")}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="general" className="pt-4">
            <form onSubmit={handleSaveMeta} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">{tMeta("docTitle")}</label>
                <Input value={title} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setTitle(e.target.value)} placeholder={tMeta("docTitlePlaceholder")} required />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">{tMeta("description")}</label>
                <Input value={description} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setDescription(e.target.value)} placeholder={tMeta("descriptionPlaceholder")} />
              </div>

              <div className="gap-3 sm:grid-cols-2 grid grid-cols-1">
                <Select value={category} onValueChange={(k) => setCategory(k as ReliquaryCategory)}>
                  <SelectTrigger className="w-full">
                    <SelectValue>{tCat(category)}</SelectValue>
                  </SelectTrigger>
                  <SelectContent className="w-48">
                    {RELIQUARY_CATEGORIES.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {tCat(cat)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={visibility} onValueChange={(k) => setVisibility(k as ReliquaryVisibility)}>
                  <SelectTrigger className="w-full">
                    <SelectValue>{tVis(visibility)}</SelectValue>
                  </SelectTrigger>
                  <SelectContent className="w-48">
                    {RELIQUARY_VISIBILITIES.map((vis) => (
                      <SelectItem key={vis} value={vis}>
                        {tVis(vis)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">{tMeta("tags")}</label>
                <Input value={tagsRaw} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setTagsRaw(e.target.value)} placeholder={tMeta("tagsPlaceholder")} />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">{tMeta("icon")}</label>
                <ReliquaryIconPicker value={icon} onChange={setIcon} placeholder={tMeta("searchIcons")} />
              </div>

              <DialogFooter>
                <Button type="submit" disabled={saving || !title.trim()}>
                  {t("saveMeta")}
                </Button>
              </DialogFooter>
            </form>
          </TabsContent>

          <TabsContent value="collaborators" className="space-y-4 pt-4">
            <div className="space-y-2">
              <label className="text-xs font-medium text-foreground">{t("inviteLabel")}</label>
              <div className="relative">
                <IconSearch className="start-3 top-2.5 size-3.5 pointer-events-none absolute text-grey-vibrant" />
                <Input value={userQuery} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setUserQuery(e.target.value)} placeholder={t("searchUsersPlaceholder")} className="ps-8 text-xs" />
              </div>

              {searchResults.length > 0 && (
                <div className="space-y-1 rounded-xl p-2 border border-border/60 bg-accent/30">
                  {searchResults
                    .filter((u) => !existingIds.has(u.id))
                    .map((u) => (
                      <div key={u.id} className="gap-2 px-2 py-1.5 text-xs flex items-center justify-between rounded-lg hover:bg-accent/60">
                        <span className="font-medium">@{u.username}</span>
                        <div className="gap-1.5 flex items-center">
                          <Button type="button" size="xs" variant="outline" onClick={() => handleUpsertCollaborator(u.id, "VIEWER")}>
                            {t("roleViewer")}
                          </Button>
                          <Button type="button" size="xs" onClick={() => handleUpsertCollaborator(u.id, "EDITOR")} className="gap-1">
                            <IconUserPlus className="size-3" />
                            <span>{t("roleEditor")}</span>
                          </Button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              {collaborators.length === 0 ? (
                <p className="text-xs text-grey-vibrant">{t("noCollaborators")}</p>
              ) : (
                collaborators.map((c) => (
                  <div key={c.id} className="gap-2 rounded-xl px-3 py-2 text-xs flex items-center justify-between border border-border/60 bg-surface/60">
                    <div className="gap-2 flex items-center">
                      <span className="font-medium">@{c.user.username}</span>
                      {c.user.displayName && <span className="text-grey-vibrant">({c.user.displayName})</span>}
                    </div>
                    <div className="gap-2 flex items-center">
                      <Badge variant={c.role === "EDITOR" ? "primary" : "secondary"} className="cursor-pointer">
                        <button type="button" onClick={() => handleUpsertCollaborator(c.userId, c.role === "EDITOR" ? "VIEWER" : "EDITOR")} className="cursor-pointer">
                          {c.role === "EDITOR" ? t("roleEditor") : t("roleViewer")}
                        </button>
                      </Badge>
                      <Button type="button" size="xs" variant="ghost" aria-label={t("remove")} onClick={() => handleRemoveCollaborator(c.userId)} className="text-negative-vibrant hover:text-negative-vibrant">
                        <IconTrash className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </TabsContent>

          <TabsContent value="danger" className="space-y-4 pt-4">
            <p className="text-xs text-grey-vibrant">{t("deleteWarning")}</p>
            {!confirmDelete ? (
              <Button type="button" variant="destructive" onClick={() => setConfirmDelete(true)}>
                {t("deleteButton")}
              </Button>
            ) : (
              <div className="gap-2 flex items-center">
                <Button type="button" variant="outline" onClick={() => setConfirmDelete(false)}>
                  {tMeta("cancel")}
                </Button>
                <Button type="button" variant="destructive" disabled={saving} onClick={handleDeleteDoc}>
                  {t("confirmDeleteButton")}
                </Button>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
