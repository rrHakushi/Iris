"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useTranslations } from "next-intl"
import { useSession } from "@NamelessLiberty/eleuthia/context/session-context"
import { useIrisApps, renderIrisAppIcon } from "@/config/irisApps"
import type { IrisApp } from "@/config/irisApps"
import { Avatar, AvatarFallback, AvatarImage, Popover, PopoverContent, PopoverTrigger, Text, Tooltip, TooltipContent, TooltipTrigger, toast, useSidebar } from "@NamelessLiberty/hephaestus"
import { IconApps, IconCheck, IconPencil, IconSelector, IconX } from "@NamelessLiberty/hephaestus/icons"
import { hasPermission } from "@NamelessLiberty/permissions"
import { cn } from "@NamelessLiberty/hephaestus"

export interface IrisAppMenuProps {
  className?: string
}

export function IrisAppMenu({ className }: IrisAppMenuProps = {}): React.JSX.Element {
  const tApp = useTranslations("navigation.appMenu")
  const irisApps = useIrisApps()
  const pathname = usePathname() || "/"
  const { data: session } = useSession()
  const { state, position, isMobile } = useSidebar()
  const [open, setOpen] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [appOrder, setAppOrder] = useState<string[]>([])
  const [draggedAppIndex, setDraggedAppIndex] = useState<number | null>(null)
  const [dragOverAppIndex, setDragOverAppIndex] = useState<number | null>(null)
  const initialAppOrderRef = useRef<string[]>([])

  useEffect(() => {
    try {
      const savedApps = localStorage.getItem("iris_app_order")
      if (savedApps) {
        setAppOrder(JSON.parse(savedApps))
      }
    } catch {
      // ignore
    }
  }, [])

  const userPermissions = (session?.user as { permissions?: Parameters<typeof hasPermission>[0] } | undefined)?.permissions ?? null

  const visibleApps = useMemo((): IrisApp[] => {
    return irisApps.filter((app: IrisApp): boolean => {
      if (!app.permissions) return true
      return hasPermission(userPermissions, app.permissions, "any")
    })
  }, [irisApps, userPermissions])

  const activeApp = useMemo(() => {
    const current = visibleApps.find((app) => (app.href !== "/" ? pathname.startsWith(app.href) : pathname === "/"))
    return current || visibleApps[0] || irisApps[0]
  }, [pathname, visibleApps, irisApps])

  const sortedApps = useMemo((): IrisApp[] => {
    if (appOrder.length === 0) return visibleApps
    return [...visibleApps].sort((a, b) => {
      const idxA = appOrder.indexOf(a.name)
      const idxB = appOrder.indexOf(b.name)
      if (idxA !== -1 && idxB !== -1) return idxA - idxB
      if (idxA !== -1) return -1
      if (idxB !== -1) return 1
      return 0
    })
  }, [visibleApps, appOrder])

  const startEditing = () => {
    initialAppOrderRef.current = [...appOrder]
    setIsEditing(true)
  }

  const cancelEditing = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setAppOrder(initialAppOrderRef.current)
    setDraggedAppIndex(null)
    setDragOverAppIndex(null)
    setIsEditing(false)
  }

  const finishEditing = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    try {
      localStorage.setItem("iris_app_order", JSON.stringify(appOrder))
      window.dispatchEvent(new CustomEvent("iris-app-order-changed"))
    } catch {
      // ignore
    }
    setDraggedAppIndex(null)
    setDragOverAppIndex(null)
    setIsEditing(false)
    toast.success(tApp("menuSaved"))
  }

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && isEditing) {
      setAppOrder(initialAppOrderRef.current)
      setDraggedAppIndex(null)
      setDragOverAppIndex(null)
      setIsEditing(false)
    }
    setOpen(nextOpen)
  }

  const handleAppDragStart = (e: React.DragEvent, index: number) => {
    if (!isEditing) return
    e.dataTransfer.setData("text/plain", String(index))
    e.dataTransfer.effectAllowed = "move"
    setDraggedAppIndex(index)
  }

  const handleAppDragOver = (e: React.DragEvent, index: number) => {
    if (!isEditing || draggedAppIndex === null) return
    e.preventDefault()
    e.dataTransfer.dropEffect = "move"
    if (dragOverAppIndex !== index) {
      setDragOverAppIndex(index)
    }
  }

  const handleAppDrop = (e: React.DragEvent, targetIndex: number) => {
    if (!isEditing) return
    e.preventDefault()
    e.stopPropagation()
    if (draggedAppIndex === null || draggedAppIndex === targetIndex) {
      setDraggedAppIndex(null)
      setDragOverAppIndex(null)
      return
    }

    const newApps = [...sortedApps]
    const [moved] = newApps.splice(draggedAppIndex, 1)
    if (moved) {
      newApps.splice(targetIndex, 0, moved)
      setAppOrder(newApps.map((a) => a.name))
    }
    setDraggedAppIndex(null)
    setDragOverAppIndex(null)
  }

  const handleAppDragEnd = () => {
    setDraggedAppIndex(null)
    setDragOverAppIndex(null)
  }

  const isHorizontal = position === "top" || position === "bottom"
  const isCollapsed = state === "collapsed" && !isMobile && !isHorizontal

  const popoverSide = position === "top" ? "bottom" : position === "bottom" ? "top" : position === "right" ? "left" : "right"

  const triggerCard = isCollapsed ? (
    <div className={cn("size-10 rounded-xl shadow-2xs flex items-center justify-center border border-(--border) bg-(--surface)/80 select-none", "group-data-[state=open]:bg-(--surface)", className)}>
      <Avatar size="s" className="size-7 bg-transparent">
        <AvatarImage src={activeApp?.icon || ""} alt={activeApp?.name || "IRIS"} />
        <AvatarFallback className="font-bold text-[10px]">{activeApp?.name?.[0] || "I"}</AvatarFallback>
      </Avatar>
    </div>
  ) : (
    <div className={cn("h-12 max-w-60 gap-2.5 rounded-xl ps-2.5 pe-2 shadow-2xs flex w-full items-center border border-(--border) bg-(--surface)/80 text-start select-none", "group-data-[state=open]:bg-(--surface)", className)}>
      <Avatar size="s" className="size-8 shrink-0 bg-transparent">
        <AvatarImage src={activeApp?.icon || ""} alt={activeApp?.name || "IRIS"} />
        <AvatarFallback className="text-xs font-bold">{activeApp?.name?.[0] || "I"}</AvatarFallback>
      </Avatar>

      <div className="min-w-0 flex flex-1 flex-col justify-center">
        <Text
          as="span"
          size="m"
          weight="bold"
          suppressHydrationWarning
          className={cn("min-w-0 leading-tight tracking-tight truncate text-[15px]", activeApp?.gradient ? "bg-clip-text text-transparent" : !activeApp?.color && "text-indigo-500")}
          style={activeApp?.gradient ? { backgroundImage: activeApp.gradient } : activeApp?.color ? { color: activeApp.color } : undefined}
        >
          {activeApp?.name || "IRIS"}
        </Text>
        {activeApp?.descriptionShort && <span className="mt-0.5 font-medium truncate text-[11px] leading-none text-grey-vibrant">{activeApp.descriptionShort}</span>}
      </div>

      <span aria-hidden="true" className="size-6 ms-auto flex shrink-0 items-center justify-center rounded-lg text-grey-vibrant group-data-[state=open]:bg-foreground/5 group-data-[state=open]:text-foreground">
        <IconSelector className="size-3.5" />
      </span>
    </div>
  )

  const trigger = (
    <PopoverTrigger
      variant="ghost"
      aria-label={activeApp?.name || "IRIS"}
      className={cn("group p-0 cursor-pointer border-0 bg-transparent hover:bg-transparent focus-visible:ring-0", isCollapsed ? "size-10 rounded-xl mx-auto flex items-center justify-center" : "h-12 max-w-60 rounded-xl w-full")}
    >
      {triggerCard}
    </PopoverTrigger>
  )

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      {isCollapsed ? (
        <Tooltip delayDuration={150}>
          <TooltipTrigger>{trigger}</TooltipTrigger>
          <TooltipContent side={popoverSide} className="gap-0.5 flex flex-col">
            <span className="font-semibold">{activeApp?.name || "IRIS"}</span>
            {activeApp?.descriptionShort && <span className="text-[11px] text-grey-vibrant">{activeApp.descriptionShort}</span>}
          </TooltipContent>
        </Tooltip>
      ) : (
        trigger
      )}

      <PopoverContent side={popoverSide} align="start" offset={10} className="w-72 rounded-2xl p-2 shadow-xl z-[70]! overflow-hidden border border-(--border)">
        {/* Switcher header */}
        <div className="gap-2 px-2 pt-1 pb-2 flex items-center justify-between">
          <div className="gap-1.5 flex items-center">
            <IconApps className="size-3.5 text-grey-vibrant" />
            <span className="font-bold tracking-wider text-[11px] text-grey-vibrant uppercase">{isEditing ? tApp("reorganizeMenu") : tApp("applications")}</span>
          </div>

          {isEditing ? (
            <div className="gap-1 flex items-center">
              <button type="button" onClick={cancelEditing} className="gap-1 px-2 py-0.5 flex cursor-pointer items-center rounded-md text-[11px] text-grey-vibrant transition-colors hover:bg-accent hover:text-foreground">
                <IconX className="size-3" />
                <span>{tApp("cancel")}</span>
              </button>
              <button
                type="button"
                onClick={finishEditing}
                className="gap-1 px-2 py-0.5 font-semibold flex cursor-pointer items-center rounded-md text-[11px] text-primary-vibrant transition-colors hover:bg-primary-vibrant/10 hover:text-primary-vibrant"
              >
                <IconCheck className="size-3.5" />
                <span>{tApp("done")}</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                startEditing()
              }}
              className="gap-1 px-2 py-0.5 flex cursor-pointer items-center rounded-md text-[11px] text-grey-vibrant transition-colors hover:bg-accent hover:text-foreground"
            >
              <IconPencil className="size-3" />
              <span>{tApp("edit")}</span>
            </button>
          )}
        </div>

        {/* App list */}
        <div className="gap-1 flex flex-col">
          {sortedApps.map((app, index) => {
            const isActive = activeApp?.id === app.id
            const isDragging = draggedAppIndex === index
            const isDragOver = dragOverAppIndex === index && draggedAppIndex !== null && draggedAppIndex !== index

            return (
              <div
                key={app.id}
                draggable={isEditing}
                onDragStart={(e) => handleAppDragStart(e, index)}
                onDragOver={(e) => handleAppDragOver(e, index)}
                onDragLeave={() => {
                  if (dragOverAppIndex === index) setDragOverAppIndex(null)
                }}
                onDrop={(e) => handleAppDrop(e, index)}
                onDragEnd={handleAppDragEnd}
                className={cn(
                  "rounded-xl transition-all duration-150 select-none",
                  isEditing && "cursor-grab hover:bg-(--surface)/60 active:cursor-grabbing",
                  isDragging && "scale-95 opacity-35",
                  isDragOver && "ring-primary ring-dashed bg-primary-vibrant/10 ring-2"
                )}
              >
                <Link
                  draggable={false}
                  href={isEditing ? "#" : app.href}
                  onClick={(e) => {
                    if (isEditing) e.preventDefault()
                    else setOpen(false)
                  }}
                  className={cn("gap-2.5 rounded-xl px-2.5 py-2 flex items-center border text-start", isEditing && "pointer-events-none", isActive ? "shadow-2xs border-(--border) bg-(--surface)/90" : "border-transparent")}
                >
                  <span className="size-8 flex shrink-0 items-center justify-center overflow-hidden rounded-full">{renderIrisAppIcon(app, "size-full")}</span>

                  <div className="min-w-0 flex flex-1 flex-col">
                    <span
                      className={cn("text-sm leading-tight font-semibold truncate", isActive && app.gradient ? "bg-clip-text text-transparent" : "text-foreground")}
                      style={isActive && app.gradient ? { backgroundImage: app.gradient } : undefined}
                    >
                      {app.name}
                    </span>
                    {app.descriptionShort && <span className="mt-0.5 leading-tight truncate text-[11px] text-grey-vibrant">{app.descriptionShort}</span>}
                  </div>
                </Link>
              </div>
            )
          })}
        </div>
      </PopoverContent>
    </Popover>
  )
}

export default IrisAppMenu
