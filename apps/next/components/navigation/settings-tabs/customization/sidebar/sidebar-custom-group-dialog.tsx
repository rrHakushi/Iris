"use client"

import React, { useState, useEffect, useMemo } from "react"
import { useTranslations } from "next-intl"
import { Badge, Button, cn, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, Input } from "@NamelessLiberty/hephaestus"
import { IconSearch, IconFolder, IconLayoutList, IconCheck, IconPlus, IconTrash, IconLink, IconFolders } from "@NamelessLiberty/hephaestus/icons"
import type { CustomSidebarGroup, CustomSidebarItem, SidebarItem, SidebarItemChild } from "@/types/sidebar-config"
import type { AppSidebarRegistryEntry } from "@/config/sidebars"
import { DOCK_GROUP_ICON_OPTIONS, renderDockGroupIcon } from "@/config/dock-group-icons"

export interface SidebarCustomGroupDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialGroup?: CustomSidebarGroup | null
  onSaveGroup: (group: CustomSidebarGroup) => void
  allAppConfigs: AppSidebarRegistryEntry[]
  existingSections: Array<{ key: string; label: string }>
}

interface SelectableShortcut {
  key: string
  label: string
  icon?: React.ReactNode
  appName: string
  sectionName?: string
}

export function SidebarCustomGroupDialog({ open, onOpenChange, initialGroup, onSaveGroup, allAppConfigs, existingSections }: SidebarCustomGroupDialogProps): React.JSX.Element {
  const t = useTranslations("navigation.sidebarSettings")
  const tDock = useTranslations("navigation.dockSettings")

  const [label, setLabel] = useState("")
  const [selectedIcon, setSelectedIcon] = useState("folder")
  const [groupType, setGroupType] = useState<"section" | "folder">("section")
  const [targetSectionKey, setTargetSectionKey] = useState<string>("")
  const [selectedKeys, setSelectedKeys] = useState<string[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [customLinks, setCustomLinks] = useState<CustomSidebarItem[]>([])

  // Custom link sub-form state
  const [newLinkLabel, setNewLinkLabel] = useState("")
  const [newLinkUrl, setNewLinkUrl] = useState("")
  const [showAddLinkForm, setShowAddLinkForm] = useState(false)

  useEffect(() => {
    if (open) {
      if (initialGroup) {
        setLabel(initialGroup.label)
        setSelectedIcon(initialGroup.icon || "folder")
        setGroupType(initialGroup.type || "section")
        setTargetSectionKey(initialGroup.targetSectionKey || existingSections[0]?.key || "")
        setSelectedKeys([...(initialGroup.itemKeys || [])])
        setCustomLinks(initialGroup.customLinks ? [...initialGroup.customLinks] : [])
      } else {
        setLabel("")
        setSelectedIcon("folder")
        setGroupType("section")
        setTargetSectionKey(existingSections[0]?.key || "")
        setSelectedKeys([])
        setCustomLinks([])
      }
      setSearchQuery("")
      setShowAddLinkForm(false)
      setNewLinkLabel("")
      setNewLinkUrl("")
    }
  }, [open, initialGroup, existingSections])

  // Extract all distinct shortcuts across all registered apps
  const availableShortcuts = useMemo((): SelectableShortcut[] => {
    const list: SelectableShortcut[] = []
    const seen = new Set<string>()

    allAppConfigs.forEach((app) => {
      app.config.forEach((section) => {
        const secLower = section.section?.toLowerCase() || ""
        if (secLower.startsWith("#$")) return

        section.items.forEach((item: SidebarItem) => {
          if ((item.position ?? 0) < 0) return

          const mainKey = item.href || item.dataKey || (item.component ? `label:${item.label}` : undefined)

          if (mainKey && !seen.has(mainKey)) {
            seen.add(mainKey)
            list.push({
              key: mainKey,
              label: item.label,
              icon: item.icon,
              appName: app.appName,
              sectionName: section.section,
            })
          }

          if (item.children) {
            item.children.forEach((child: SidebarItemChild) => {
              const childKey = child.href || (child as any).dataKey || (child.component ? `label:${child.label}` : undefined)

              if (childKey && !seen.has(childKey)) {
                seen.add(childKey)
                list.push({
                  key: childKey,
                  label: child.label,
                  icon: child.icon || item.icon,
                  appName: app.appName,
                  sectionName: item.label || section.section,
                })
              }
            })
          }
        })
      })
    })

    return list
  }, [allAppConfigs])

  // Filtered shortcuts based on user search query
  const filteredShortcuts = useMemo(() => {
    if (!searchQuery.trim()) return availableShortcuts
    const q = searchQuery.toLowerCase().trim()
    return availableShortcuts.filter((s) => s.label.toLowerCase().includes(q) || s.appName.toLowerCase().includes(q) || (s.sectionName && s.sectionName.toLowerCase().includes(q)))
  }, [availableShortcuts, searchQuery])

  const toggleKey = (key: string) => {
    setSelectedKeys((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]))
  }

  const handleAddCustomLink = () => {
    if (!newLinkLabel.trim() || !newLinkUrl.trim()) return
    const newLink: CustomSidebarItem = {
      id: `link-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: newLinkLabel.trim(),
      href: newLinkUrl.trim(),
      icon: "pin",
      isExternal: newLinkUrl.startsWith("http://") || newLinkUrl.startsWith("https://"),
    }
    setCustomLinks((prev) => [...prev, newLink])
    setNewLinkLabel("")
    setNewLinkUrl("")
    setShowAddLinkForm(false)
  }

  const handleRemoveCustomLink = (id: string) => {
    setCustomLinks((prev) => prev.filter((l) => l.id !== id))
  }

  const handleSave = () => {
    if (!label.trim()) return
    if (groupType === "folder" && selectedKeys.length === 0 && customLinks.length === 0) return

    const group: CustomSidebarGroup = {
      id: initialGroup?.id || `group-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      label: label.trim(),
      icon: selectedIcon,
      type: groupType,
      targetSectionKey: groupType === "folder" ? targetSectionKey : undefined,
      itemKeys: selectedKeys,
      customLinks: customLinks.length > 0 ? customLinks : undefined,
    }

    onSaveGroup(group)
    onOpenChange(false)
  }

  const isSaveDisabled = !label.trim() || (groupType === "folder" && selectedKeys.length === 0 && customLinks.length === 0)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="gap-2 flex items-center">{initialGroup ? <span>{t("editCustomGroup")}</span> : <span>{t("createCustomGroup")}</span>}</DialogTitle>
        </DialogHeader>

        <div className="gap-4 pr-1 flex max-h-[66vh] flex-col overflow-y-auto">
          {/* 1. Group Name & Presentation Type */}
          <div className="space-y-3 rounded-2xl p-3.5 border border-border/60 bg-(--accent)/20">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">{t("groupName")}</label>
              <Input value={label} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setLabel(e.target.value)} placeholder={t("groupNamePlaceholder")} maxLength={32} className="text-sm bg-background" autoFocus />
            </div>

            {/* Presentation Type: Section vs Folder */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">{t("groupType")}</label>
              <div className="gap-2 grid grid-cols-2">
                <button
                  type="button"
                  onClick={() => setGroupType("section")}
                  className={cn(
                    "gap-1 rounded-xl p-2.5 flex cursor-pointer flex-col items-start border text-start transition-all",
                    groupType === "section" ? "border-primary shadow-xs ring-primary/30 bg-primary-vibrant/10 ring-1" : "border-border/60 bg-background hover:bg-(--accent)/60"
                  )}
                >
                  <div className="gap-1.5 flex items-center">
                    <IconLayoutList className="size-4 text-primary-vibrant" />
                    <span className="text-xs font-bold text-foreground">{t("typeSection")}</span>
                  </div>
                  <span className="text-[11px] text-(--color-grey-vibrant)">{t("typeSectionDesc")}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setGroupType("folder")}
                  className={cn(
                    "gap-1 rounded-xl p-2.5 flex cursor-pointer flex-col items-start border text-start transition-all",
                    groupType === "folder" ? "border-primary shadow-xs ring-primary/30 bg-primary-vibrant/10 ring-1" : "border-border/60 bg-background hover:bg-(--accent)/60"
                  )}
                >
                  <div className="gap-1.5 flex items-center">
                    <IconFolders className="size-4 text-primary-vibrant" />
                    <span className="text-xs font-bold text-foreground">{t("typeFolder")}</span>
                  </div>
                  <span className="text-[11px] text-(--color-grey-vibrant)">{t("typeFolderDesc")}</span>
                </button>
              </div>
            </div>

            {/* If Folder: Target Section Picker */}
            {groupType === "folder" && existingSections.length > 0 && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">{t("targetSection")}</label>
                <select
                  value={targetSectionKey}
                  onChange={(e) => setTargetSectionKey(e.target.value)}
                  className="rounded-xl px-3 py-1.5 text-xs font-medium focus:border-primary focus:ring-primary w-full border border-border/70 bg-background text-foreground outline-hidden focus:ring-1"
                >
                  {existingSections.map((sec) => (
                    <option key={sec.key} value={sec.key}>
                      {sec.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Icon Selector */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">{t("groupIcon")}</label>
              <div className="gap-1.5 py-1 flex flex-wrap items-center">
                {DOCK_GROUP_ICON_OPTIONS.map((opt) => {
                  const IconComp = opt.icon
                  const isSelected = selectedIcon === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedIcon(opt.id)}
                      className={cn(
                        "size-9 rounded-xl flex shrink-0 cursor-pointer items-center justify-center border transition-all duration-150 select-none",
                        isSelected ? "border-primary shadow-xs bg-primary-vibrant/20 text-primary-vibrant" : "border-border/60 bg-background text-(--color-grey-vibrant) hover:bg-(--accent)/80 hover:text-foreground"
                      )}
                      title={opt.label}
                      aria-label={opt.label}
                    >
                      <IconComp className="size-4.5" />
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* 2. Custom Direct URL Links Inside Group */}
          <div className="space-y-2 rounded-2xl p-3.5 border border-border/60 bg-(--accent)/20">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground">{t("customLinksInGroup")}</span>
              <Button type="button" variant="outline" size="xs" onClick={() => setShowAddLinkForm(!showAddLinkForm)} className="gap-1 text-[11px]">
                <IconPlus className="size-3" />
                <span>{t("addLink")}</span>
              </Button>
            </div>

            {showAddLinkForm && (
              <div className="gap-2 rounded-xl p-2.5 flex flex-col border border-border/70 bg-background">
                <Input value={newLinkLabel} onChange={(e) => setNewLinkLabel(e.target.value)} placeholder={t("linkLabelPlaceholder")} className="h-8 text-xs" />
                <Input value={newLinkUrl} onChange={(e) => setNewLinkUrl(e.target.value)} placeholder={t("linkUrlPlaceholder")} className="h-8 text-xs" />
                <div className="gap-1.5 flex justify-end">
                  <Button type="button" variant="ghost" size="xs" onClick={() => setShowAddLinkForm(false)}>
                    {t("cancel")}
                  </Button>
                  <Button type="button" size="xs" onClick={handleAddCustomLink} disabled={!newLinkLabel.trim() || !newLinkUrl.trim()}>
                    {t("add")}
                  </Button>
                </div>
              </div>
            )}

            {customLinks.length > 0 && (
              <div className="gap-1.5 pt-1 flex flex-col">
                {customLinks.map((link) => (
                  <div key={link.id} className="rounded-xl px-2.5 py-1.5 text-xs flex items-center justify-between border border-border/50 bg-background">
                    <div className="gap-2 flex items-center truncate">
                      <IconLink className="size-3.5 shrink-0 text-primary-vibrant" />
                      <span className="font-semibold truncate">{link.label}</span>
                      <span className="truncate text-[11px] text-(--color-grey-vibrant)">({link.href})</span>
                    </div>
                    <button type="button" onClick={() => handleRemoveCustomLink(link.id)} className="cursor-pointer text-(--color-grey-vibrant) hover:text-negative-vibrant">
                      <IconTrash className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 3. Search and Select App Shortcuts */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground">{t("selectShortcuts")}</span>
              <Badge variant="secondary" className="text-[10px]">
                {selectedKeys.length} {t("itemsSelected")}
              </Badge>
            </div>

            <div className="relative">
              <IconSearch className="left-3 size-4 absolute top-1/2 -translate-y-1/2 text-(--color-grey-vibrant)" />
              <Input value={searchQuery} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchQuery(e.target.value)} placeholder={t("searchShortcutsPlaceholder")} className="ps-9 text-xs bg-background" />
            </div>

            <div className="max-h-56 gap-1.5 rounded-2xl p-2 flex flex-col overflow-y-auto border border-border/60 bg-(--surface)/30">
              {filteredShortcuts.length === 0 ? (
                <div className="py-6 text-xs text-center text-(--color-grey-vibrant)">{t("noShortcutsFound")}</div>
              ) : (
                filteredShortcuts.map((s) => {
                  const isChecked = selectedKeys.includes(s.key)
                  return (
                    <button
                      key={s.key}
                      type="button"
                      onClick={() => toggleKey(s.key)}
                      className={cn(
                        "rounded-xl px-3 py-2 flex w-full cursor-pointer items-center justify-between border text-start transition-all duration-150 select-none",
                        isChecked ? "border-primary/50 shadow-xs bg-primary-vibrant/10" : "border-transparent bg-background/60 hover:border-border hover:bg-(--accent)/40"
                      )}
                    >
                      <div className="gap-2.5 flex items-center truncate">
                        <div className={cn("size-7 flex shrink-0 items-center justify-center rounded-lg transition-colors", isChecked ? "text-primary-vibrant-foreground bg-primary-vibrant" : "bg-(--accent) text-(--color-grey-vibrant)")}>
                          {s.icon ? <span className="size-4 shrink-0">{s.icon}</span> : <IconFolder className="size-4" />}
                        </div>
                        <div className="flex flex-col truncate">
                          <span className="text-xs font-semibold truncate text-foreground">{s.label}</span>
                          <div className="gap-1.5 flex items-center text-[10px] text-(--color-grey-vibrant)">
                            <span className="font-medium text-foreground/80">{s.appName}</span>
                            {s.sectionName && (
                              <>
                                <span>•</span>
                                <span className="truncate">{s.sectionName}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div
                        className={cn(
                          "size-5 flex shrink-0 items-center justify-center rounded-md border transition-colors",
                          isChecked ? "border-primary text-primary-vibrant-foreground bg-primary-vibrant" : "border-border/70 bg-background"
                        )}
                      >
                        {isChecked && <IconCheck className="size-3.5 stroke-[3]" />}
                      </div>
                    </button>
                  )
                })
              )}
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:justify-end">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {t("cancel")}
          </Button>
          <Button type="button" onClick={handleSave} disabled={isSaveDisabled} className="gap-1.5 font-bold">
            <IconCheck className="size-3.5" />
            <span>{initialGroup ? t("updateGroup") : t("saveGroup")}</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
