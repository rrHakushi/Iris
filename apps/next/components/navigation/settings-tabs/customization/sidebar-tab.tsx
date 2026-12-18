"use client"

import React, { useState, useEffect, useMemo, useCallback } from "react"
import { usePathname } from "next/navigation"
import { useTranslations } from "next-intl"
import { useSession } from "@NamelessLiberty/eleuthia/context/session-context"
import { useUser } from "@NamelessLiberty/eleuthia/context/user-context"
import { useIrisSidebar } from "../../sidebar-provider"
import type { SettingsTabProps } from "../types"
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, cn, Spinner, toast } from "@NamelessLiberty/hephaestus"
import { IconCheck, IconRotate2, IconRefresh, IconLayoutSidebar, IconLayoutSidebarRight, IconLayoutNavbar, IconLayoutBottombar, IconAdjustmentsHorizontal, IconApps } from "@NamelessLiberty/hephaestus/icons"
import { getSidebarCustomization, getAppSidebarCustomization, type SidebarPosition } from "@NamelessLiberty/shared"
import type { AppSidebarCustomization, CustomSidebarGroup, CustomSidebarItem } from "@/types/sidebar-config"
import { useAllAppSidebarConfigs } from "@/config/sidebars"
import { filterSidebarConfig, applySidebarCustomization, getSectionKey } from "@/lib/navigation"
import { SidebarCanvasEditor } from "./sidebar/sidebar-canvas-editor"
import { SidebarCustomGroupDialog } from "./sidebar/sidebar-custom-group-dialog"
import { SidebarCustomLinkDialog } from "./sidebar/sidebar-custom-link-dialog"

const POSITION_STORAGE_KEY = "iris-sidebar-position"
const SIDEBAR_CUSTOMIZATION_STORAGE_KEY = "iris-sidebar-customization"

interface PositionOption {
  id: SidebarPosition
  labelKey: "left" | "right" | "top" | "bottom"
  icon: React.ComponentType<{ className?: string }>
}

const POSITION_OPTIONS: PositionOption[] = [
  {
    id: "left",
    labelKey: "left",
    icon: IconLayoutSidebar,
  },
  {
    id: "right",
    labelKey: "right",
    icon: IconLayoutSidebarRight,
  },
  {
    id: "top",
    labelKey: "top",
    icon: IconLayoutNavbar,
  },
  {
    id: "bottom",
    labelKey: "bottom",
    icon: IconLayoutBottombar,
  },
]

export function SidebarSettingsTab({ setFooterContent }: SettingsTabProps): React.JSX.Element {
  const t = useTranslations("navigation.sidebarSettings")
  const { data: session } = useSession()
  const { user, updateSidebar } = useUser()
  const pathname = usePathname() || "/"
  const { sidebarConfig: currentActiveConfig, position: currentActivePosition, setPosition: setGlobalPosition } = useIrisSidebar()

  // Multi-app navigation configurations registry
  const baseAppConfigs = useAllAppSidebarConfigs(session)

  // Resolve currently active app with priority: pathname match -> active config match -> default 'borealis'
  const defaultActiveAppId = useMemo(() => {
    if (pathname.startsWith("/akaromi") || pathname.startsWith("/iris-pass")) return "akaromi"
    if (pathname.startsWith("/kiroshi") || pathname.startsWith("/iris-search")) return "kiroshi"
    if (pathname.startsWith("/tesseract")) return "tesseract"
    if (pathname.startsWith("/eleuthia") || pathname.startsWith("/iris-account")) return "eleuthia"
    if (currentActiveConfig && currentActiveConfig.length > 0) {
      const match = baseAppConfigs.find((app) => app.config.some((sec) => currentActiveConfig.some((s) => s.section === sec.section)))
      if (match) return match.appId
    }
    return "borealis"
  }, [pathname, currentActiveConfig, baseAppConfigs])

  const [activeAppId, setActiveAppId] = useState<string>(defaultActiveAppId)

  // Use currently active runtime config as default for the active app
  const allAppConfigs = useMemo(() => {
    if (!currentActiveConfig || currentActiveConfig.length === 0) {
      return baseAppConfigs
    }
    return baseAppConfigs.map((app) => {
      if (app.appId === defaultActiveAppId) {
        return {
          ...app,
          config: currentActiveConfig,
        }
      }
      return app
    })
  }, [baseAppConfigs, currentActiveConfig, defaultActiveAppId])

  // Resolve initial position with priority: user customization -> localStorage -> context position -> default 'left'
  const initialResolvedPosition = useMemo((): SidebarPosition => {
    if (user?.customization) {
      const userPos = getSidebarCustomization(user.customization).position
      if (userPos && ["left", "right", "top", "bottom"].includes(userPos)) {
        return userPos
      }
    }
    if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem(POSITION_STORAGE_KEY) as SidebarPosition | null
        if (stored && ["left", "right", "top", "bottom"].includes(stored)) {
          return stored
        }
      } catch {
        // ignore
      }
    }
    return currentActivePosition || "left"
  }, [user?.customization, currentActivePosition])

  const [tempPosition, setTempPosition] = useState<SidebarPosition>(initialResolvedPosition)
  const [savedPosition, setSavedPosition] = useState<SidebarPosition>(initialResolvedPosition)

  // Per-app customization state map: appId -> AppSidebarCustomization
  const initialAppCustomizations = useMemo((): Record<string, AppSidebarCustomization> => {
    const map: Record<string, AppSidebarCustomization> = {}

    if (user?.customization) {
      const sidebarCust = getSidebarCustomization(user.customization)
      if (sidebarCust.apps && typeof sidebarCust.apps === "object") {
        Object.entries(sidebarCust.apps).forEach(([appId, appCust]) => {
          map[appId] = appCust
        })
      }
    } else if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem(SIDEBAR_CUSTOMIZATION_STORAGE_KEY)
        if (stored) {
          const parsed = JSON.parse(stored)
          if (parsed && typeof parsed === "object") {
            Object.assign(map, parsed)
          }
        }
      } catch {
        // ignore
      }
    }

    return map
  }, [user?.customization])

  const [tempAppCustomizations, setTempAppCustomizations] = useState<Record<string, AppSidebarCustomization>>(initialAppCustomizations)
  const [savedAppCustomizations, setSavedAppCustomizations] = useState<Record<string, AppSidebarCustomization>>(initialAppCustomizations)

  const [isSaving, setIsSaving] = useState(false)

  // Dialogs state
  const [groupDialogOpen, setGroupDialogOpen] = useState(false)
  const [editingGroup, setEditingGroup] = useState<CustomSidebarGroup | null>(null)
  const [linkDialogOpen, setLinkDialogOpen] = useState(false)
  const [editingLink, setEditingLink] = useState<CustomSidebarItem | null>(null)

  // Sync when user data arrives or changes
  useEffect(() => {
    if (user?.customization) {
      const sidebarCust = getSidebarCustomization(user.customization)
      if (sidebarCust.position && ["left", "right", "top", "bottom"].includes(sidebarCust.position)) {
        setTempPosition(sidebarCust.position)
        setSavedPosition(sidebarCust.position)
      }
      if (sidebarCust.apps && typeof sidebarCust.apps === "object") {
        setTempAppCustomizations(sidebarCust.apps)
        setSavedAppCustomizations(sidebarCust.apps)
      }
    }
  }, [user?.customization])

  const isDirty = useMemo(() => {
    const posDirty = tempPosition !== savedPosition
    const custDirty = JSON.stringify(tempAppCustomizations) !== JSON.stringify(savedAppCustomizations)
    return posDirty || custDirty
  }, [tempPosition, savedPosition, tempAppCustomizations, savedAppCustomizations])

  // Current active app raw base configuration
  const activeAppEntry = useMemo(() => allAppConfigs.find((a) => a.appId === activeAppId) || allAppConfigs[0], [allAppConfigs, activeAppId])

  const userPermissions = user?.permissions
  const filteredBaseConfig = useMemo(() => {
    // If editing the currently active app and active config is available, use currently active config as default
    if (activeAppId === defaultActiveAppId && currentActiveConfig && currentActiveConfig.length > 0) {
      return currentActiveConfig
    }
    if (!activeAppEntry) return []
    return filterSidebarConfig(activeAppEntry.config, userPermissions)
  }, [activeAppId, defaultActiveAppId, currentActiveConfig, activeAppEntry, userPermissions])

  // Current active app customization object
  const currentAppCustomization: AppSidebarCustomization = useMemo(() => {
    return (
      tempAppCustomizations[activeAppId] || {
        sectionOrder: [],
        hiddenSections: [],
        itemOrder: {},
        hiddenItems: [],
        itemOverrides: {},
        childrenOrder: {},
        hiddenChildren: [],
        customGroups: [],
        customLinks: [],
      }
    )
  }, [tempAppCustomizations, activeAppId])

  // Preview config with customizations applied (excluding hidden items from sidebar canvas, preserving empty sections)
  const previewConfig = useMemo(() => {
    return applySidebarCustomization(filteredBaseConfig, currentAppCustomization, allAppConfigs, { includeHidden: false, preserveEmptySections: true })
  }, [filteredBaseConfig, currentAppCustomization, allAppConfigs])

  // Existing sections for target section pickers
  const existingSections = useMemo(() => {
    return previewConfig
      .filter((s) => !s.section?.startsWith("#$"))
      .map((s) => ({
        key: getSectionKey(s),
        label: s.section || t("unnamedSection"),
      }))
  }, [previewConfig, t])

  // Handlers for customization updates
  const handleUpdateAppCustomization = useCallback(
    (updated: AppSidebarCustomization) => {
      setTempAppCustomizations((prev) => ({
        ...prev,
        [activeAppId]: updated,
      }))
    },
    [activeAppId]
  )

  const handleResetAppLayout = useCallback(() => {
    setTempAppCustomizations((prev) => {
      const copy = { ...prev }
      delete copy[activeAppId]
      return copy
    })
    toast.info(t("resetSectionSuccess"))
  }, [activeAppId, t])

  const handleSelectPosition = useCallback((newPos: SidebarPosition) => {
    setTempPosition(newPos)
  }, [])

  const handleResetToDefault = useCallback(() => {
    setTempPosition("left")
    toast.info(t("resetSuccess"))
  }, [t])

  const handleResetAll = useCallback(() => {
    setTempPosition(savedPosition)
    setTempAppCustomizations(savedAppCustomizations)
  }, [savedPosition, savedAppCustomizations])

  // Dialog actions
  const handleSaveGroup = useCallback(
    (group: CustomSidebarGroup) => {
      const current = currentAppCustomization
      const groups = current.customGroups || []
      const existingIdx = groups.findIndex((g) => g.id === group.id)

      let updatedGroups: CustomSidebarGroup[]
      if (existingIdx >= 0) {
        updatedGroups = [...groups]
        updatedGroups[existingIdx] = group
      } else {
        updatedGroups = [...groups, group]
      }

      let updatedSectionOrder = current.sectionOrder || []
      const updatedItemOrder = { ...(current.itemOrder || {}) }

      if (group.type === "section") {
        const secKey = `group-sec:${group.id}`
        if (!updatedSectionOrder.includes(secKey)) {
          updatedSectionOrder = [...updatedSectionOrder, secKey]
        }
        if (!updatedItemOrder[secKey]) {
          updatedItemOrder[secKey] = [...(group.itemKeys || [])]
        }
      }

      handleUpdateAppCustomization({
        ...current,
        customGroups: updatedGroups,
        sectionOrder: updatedSectionOrder,
        itemOrder: updatedItemOrder,
      })
    },
    [currentAppCustomization, handleUpdateAppCustomization]
  )

  const handleSaveLink = useCallback(
    (link: CustomSidebarItem, targetSectionKey?: string) => {
      const current = currentAppCustomization
      const links = current.customLinks || []
      const existingIdx = links.findIndex((l) => l.id === link.id)

      let updatedLinks: CustomSidebarItem[]
      if (existingIdx >= 0) {
        updatedLinks = [...links]
        updatedLinks[existingIdx] = link
      } else {
        updatedLinks = [...links, link]
      }

      handleUpdateAppCustomization({
        ...current,
        customLinks: updatedLinks,
      })
    },
    [currentAppCustomization, handleUpdateAppCustomization]
  )

  const handleSave = useCallback(async () => {
    setIsSaving(true)
    try {
      // 1. Save to local storage for instant zero-latency access
      try {
        localStorage.setItem(POSITION_STORAGE_KEY, tempPosition)
        localStorage.setItem(SIDEBAR_CUSTOMIZATION_STORAGE_KEY, JSON.stringify(tempAppCustomizations))
      } catch {
        // ignore
      }

      // 2. Dispatch cross-component events
      setGlobalPosition(tempPosition)
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("iris-sidebar-position-changed", {
            detail: tempPosition,
          })
        )
        window.dispatchEvent(
          new CustomEvent("iris-sidebar-customization-changed", {
            detail: tempAppCustomizations,
          })
        )
      }

      // 3. Persist to server / cloud user profile
      await updateSidebar({
        position: tempPosition,
        apps: tempAppCustomizations,
      })

      setSavedPosition(tempPosition)
      setSavedAppCustomizations(tempAppCustomizations)
      toast.success(t("updateSuccess"))
    } catch (err) {
      console.error("Failed to save sidebar customizations:", err)
      toast.error(t("updateFailed"))
    } finally {
      setIsSaving(false)
    }
  }, [tempPosition, tempAppCustomizations, setGlobalPosition, updateSidebar, t])

  // Inject Save/Reset footer actions into settings modal
  useEffect(() => {
    setFooterContent?.(
      <div className="flex w-full items-center justify-between">
        <div className="gap-2 flex items-center">
          {isDirty && (
            <Badge variant="outline" className="animate-pulse border-amber-500/40 bg-amber-500/10 text-xs text-amber-400">
              {t("unsavedChanges")}
            </Badge>
          )}
        </div>

        <div className="gap-2 flex items-center">
          <Button type="button" variant="ghost" disabled={!isDirty || isSaving} onClick={handleResetAll}>
            <IconRotate2 data-icon="inline-start" className="size-3.5" />
            <span>{t("reset")}</span>
          </Button>

          <Button type="button" disabled={!isDirty || isSaving} onClick={handleSave} className="gap-1.5 font-bold">
            {isSaving ? (
              <>
                <Spinner className="size-3.5" />
                <span>{t("saving")}</span>
              </>
            ) : (
              <>
                <IconCheck data-icon="inline-start" className="size-3.5" />
                <span>{t("saveChanges")}</span>
              </>
            )}
          </Button>
        </div>
      </div>
    )

    return () => {
      setFooterContent?.(null)
    }
  }, [isDirty, isSaving, handleResetAll, handleSave, setFooterContent, t])

  return (
    <div className="animate-in space-y-6 pb-6 fade-in-50 w-full flex-1 duration-200">
      {/* 1. Position Selector Grid */}
      <Card className="shadow-xs border border-border/70 bg-(--surface)/60">
        <CardHeader className="pb-3">
          <div className="gap-2.5 flex flex-wrap items-center justify-between">
            <div className="gap-2 flex items-center">
              <IconAdjustmentsHorizontal className="size-4.5 shrink-0 text-primary-vibrant" aria-hidden="true" />
              <CardTitle className="text-sm font-semibold whitespace-nowrap">{t("position")}</CardTitle>
            </div>
            <Button type="button" variant="outline" size="xs" onClick={handleResetToDefault} className="gap-1 text-[11px] text-(--color-grey-vibrant) hover:text-foreground">
              <IconRefresh data-icon="inline-start" className="size-3" />
              <span>{t("resetToDefault")}</span>
            </Button>
          </div>
          <CardDescription className="text-xs">{t("positionDescription")}</CardDescription>
        </CardHeader>

        <CardContent>
          <div className="gap-3 sm:grid-cols-2 lg:grid-cols-4 grid grid-cols-1">
            {POSITION_OPTIONS.map((opt) => {
              const Icon = opt.icon
              const isSelected = tempPosition === opt.id

              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectPosition(opt.id)}
                  className={cn(
                    "group gap-3 rounded-2xl p-4 relative flex cursor-pointer flex-col items-start border text-start transition-all duration-200 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
                    isSelected ? "border-primary ring-primary/30 bg-primary-vibrant/10 shadow-sm ring-1" : "border-border/70 bg-(--accent)/20 hover:border-border hover:bg-(--accent)/40"
                  )}
                >
                  {/* Visual Layout Mockup Diagram */}
                  <div className="h-20 rounded-xl p-2 shadow-inner flex w-full items-center justify-center border border-border/60 bg-background/80">
                    <div className="relative flex h-full w-full overflow-hidden rounded-lg border border-border/70 bg-(--accent)/40">
                      {opt.id === "left" && (
                        <div className="flex size-full flex-row">
                          <div className="border-primary/40 h-full w-1/4 rounded-s-md border-e bg-primary-vibrant/30" />
                          <div className="gap-1 p-1 flex flex-1 flex-col">
                            <div className="h-2 rounded-xs w-3/4 bg-(--color-grey-vibrant)/20" />
                            <div className="h-2 rounded-xs w-1/2 bg-(--color-grey-vibrant)/15" />
                          </div>
                        </div>
                      )}

                      {opt.id === "right" && (
                        <div className="flex size-full flex-row">
                          <div className="gap-1 p-1 flex flex-1 flex-col">
                            <div className="h-2 rounded-xs w-3/4 bg-(--color-grey-vibrant)/20" />
                            <div className="h-2 rounded-xs w-1/2 bg-(--color-grey-vibrant)/15" />
                          </div>
                          <div className="border-primary/40 h-full w-1/4 rounded-e-md border-s bg-primary-vibrant/30" />
                        </div>
                      )}

                      {opt.id === "top" && (
                        <div className="flex size-full flex-col">
                          <div className="gap-1 border-primary/40 px-1 flex h-1/3 w-full items-center rounded-t-md border-b bg-primary-vibrant/30">
                            <div className="size-1.5 rounded-full bg-primary-vibrant" />
                            <div className="h-1.5 rounded-xs w-1/3 bg-primary-vibrant/50" />
                          </div>
                          <div className="gap-1 p-1 flex flex-1 flex-col">
                            <div className="h-2 rounded-xs w-3/4 bg-(--color-grey-vibrant)/20" />
                            <div className="h-2 rounded-xs w-1/2 bg-(--color-grey-vibrant)/15" />
                          </div>
                        </div>
                      )}

                      {opt.id === "bottom" && (
                        <div className="flex size-full flex-col">
                          <div className="gap-1 p-1 flex flex-1 flex-col">
                            <div className="h-2 rounded-xs w-3/4 bg-(--color-grey-vibrant)/20" />
                            <div className="h-2 rounded-xs w-1/2 bg-(--color-grey-vibrant)/15" />
                          </div>
                          <div className="gap-1 border-primary/40 px-1 flex h-1/3 w-full items-center rounded-b-md border-t bg-primary-vibrant/30">
                            <div className="size-1.5 rounded-full bg-primary-vibrant" />
                            <div className="h-1.5 rounded-xs w-1/3 bg-primary-vibrant/50" />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Header & Title */}
                  <div className="flex w-full items-center justify-between">
                    <div className="gap-2 flex items-center">
                      <div
                        className={cn(
                          "size-7 flex items-center justify-center rounded-lg transition-colors",
                          isSelected ? "text-primary-vibrant-foreground bg-primary-vibrant" : "bg-(--accent) text-(--color-grey-vibrant) group-hover:text-foreground"
                        )}
                      >
                        <Icon className="size-4" />
                      </div>
                      <span className="text-xs font-semibold text-foreground">{t(opt.labelKey)}</span>
                    </div>

                    {isSelected && (
                      <Badge className="size-5 p-0 text-primary-vibrant-foreground flex shrink-0 items-center justify-center rounded-full bg-primary-vibrant">
                        <IconCheck className="size-3 stroke-[3]" />
                      </Badge>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* 2. Desktop Sidebar Layout & Available Inventory */}
      <Card className="shadow-xs border border-border/70 bg-(--surface)/60">
        <CardHeader className="pb-3">
          <div className="gap-3 sm:flex-row sm:items-center sm:justify-between flex flex-col">
            <div className="gap-2 flex items-center">
              <IconLayoutSidebar className="size-4.5 text-primary-vibrant" />
              <CardTitle className="text-sm font-semibold">{t("sidebarLayout")}</CardTitle>
            </div>

            {/* App Selector Tabs */}
            {allAppConfigs.length > 1 && (
              <div className="gap-1 rounded-xl p-1 flex items-center border border-border/70 bg-(--accent)/40">
                {allAppConfigs.map((app) => (
                  <button
                    key={app.appId}
                    type="button"
                    onClick={() => setActiveAppId(app.appId)}
                    className={cn(
                      "gap-1.5 px-2.5 py-1 text-xs font-medium flex cursor-pointer items-center rounded-lg transition-all select-none",
                      activeAppId === app.appId ? "font-bold shadow-2xs bg-background text-foreground" : "text-(--color-grey-vibrant) hover:text-foreground"
                    )}
                  >
                    <IconApps className="size-3.5" />
                    <span>{app.appName}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </CardHeader>

        <CardContent>
          <SidebarCanvasEditor
            appId={activeAppId}
            appName={activeAppEntry?.appName || "IRIS"}
            position={tempPosition}
            configuredSections={previewConfig}
            customization={currentAppCustomization}
            allAppConfigs={allAppConfigs}
            onChangeCustomization={handleUpdateAppCustomization}
            onOpenCreateGroup={() => {
              setEditingGroup(null)
              setGroupDialogOpen(true)
            }}
            onOpenEditGroup={(group) => {
              setEditingGroup(group)
              setGroupDialogOpen(true)
            }}
            onOpenCreateLink={() => {
              setEditingLink(null)
              setLinkDialogOpen(true)
            }}
            onResetLayout={handleResetAppLayout}
          />
        </CardContent>
      </Card>

      {/* Modals */}
      <SidebarCustomGroupDialog open={groupDialogOpen} onOpenChange={setGroupDialogOpen} initialGroup={editingGroup} onSaveGroup={handleSaveGroup} allAppConfigs={allAppConfigs} existingSections={existingSections} />

      <SidebarCustomLinkDialog open={linkDialogOpen} onOpenChange={setLinkDialogOpen} initialLink={editingLink} onSaveLink={handleSaveLink} existingSections={existingSections} />
    </div>
  )
}

export default SidebarSettingsTab
