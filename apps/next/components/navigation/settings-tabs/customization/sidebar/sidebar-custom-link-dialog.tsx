"use client"

import React, { useState, useEffect } from "react"
import { useTranslations } from "next-intl"
import { Button, cn, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, Input } from "@NamelessLiberty/hephaestus"
import { IconCheck, IconLink, IconPin } from "@NamelessLiberty/hephaestus/icons"
import type { CustomSidebarItem } from "@/types/sidebar-config"
import { DOCK_GROUP_ICON_OPTIONS, renderDockGroupIcon } from "@/config/dock-group-icons"

export interface SidebarCustomLinkDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialLink?: CustomSidebarItem | null
  onSaveLink: (link: CustomSidebarItem, targetSectionKey?: string) => void
  existingSections: Array<{ key: string; label: string }>
}

export function SidebarCustomLinkDialog({ open, onOpenChange, initialLink, onSaveLink, existingSections }: SidebarCustomLinkDialogProps): React.JSX.Element {
  const t = useTranslations("navigation.sidebarSettings")

  const [label, setLabel] = useState("")
  const [href, setHref] = useState("")
  const [selectedIcon, setSelectedIcon] = useState("pin")
  const [targetSectionKey, setTargetSectionKey] = useState("")

  useEffect(() => {
    if (open) {
      if (initialLink) {
        setLabel(initialLink.label)
        setHref(initialLink.href)
        setSelectedIcon(initialLink.icon || "pin")
      } else {
        setLabel("")
        setHref("")
        setSelectedIcon("pin")
      }
      setTargetSectionKey(existingSections[0]?.key || "")
    }
  }, [open, initialLink, existingSections])

  const handleSave = () => {
    if (!label.trim() || !href.trim()) return

    const link: CustomSidebarItem = {
      id: initialLink?.id || `link-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      label: label.trim(),
      href: href.trim(),
      icon: selectedIcon,
      isExternal: href.startsWith("http://") || href.startsWith("https://"),
    }

    onSaveLink(link, targetSectionKey)
    onOpenChange(false)
  }

  const isSaveDisabled = !label.trim() || !href.trim()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="gap-2 flex items-center">
            <IconLink className="size-5 text-primary-vibrant" />
            <span>{initialLink ? t("editCustomLink") : t("addCustomLink")}</span>
          </DialogTitle>
        </DialogHeader>

        <div className="gap-4 py-2 flex flex-col">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">{t("linkLabel")}</label>
            <Input value={label} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setLabel(e.target.value)} placeholder={t("linkLabelPlaceholder")} maxLength={32} className="text-sm bg-background" autoFocus />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">{t("linkUrl")}</label>
            <Input value={href} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setHref(e.target.value)} placeholder={t("linkUrlPlaceholder")} className="text-sm bg-background" />
          </div>

          {existingSections.length > 0 && (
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

        <DialogFooter className="gap-2 sm:justify-end">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {t("cancel")}
          </Button>
          <Button type="button" onClick={handleSave} disabled={isSaveDisabled} className="gap-1.5 font-bold">
            <IconCheck className="size-3.5" />
            <span>{initialLink ? t("updateLink") : t("saveLink")}</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
