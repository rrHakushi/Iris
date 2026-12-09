"use client"

import React, { useMemo, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useTranslations } from "next-intl"
import { useSession } from "@/context/session-context"
import { useIrisApps, renderIrisAppIcon } from "@/config/irisApps"
import type { IrisApp } from "@/config/irisApps"
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Text,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  useSidebar,
} from "@NamelessLiberty/hephaestus"
import { IconApps, IconSelector } from "@NamelessLiberty/hephaestus/icons"
import { hasPermission } from "@NamelessLiberty/permissions"
import { cn } from "@workspace/ui/lib/utils"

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

  const isHorizontal = position === "top" || position === "bottom"
  const isCollapsed = state === "collapsed" && !isMobile && !isHorizontal

  const popoverSide = position === "top" ? "bottom" : position === "bottom" ? "top" : position === "right" ? "left" : "right"

  const triggerCard = isCollapsed ? (
    <div
      className={cn(
        "flex size-10 items-center justify-center rounded-xl border border-(--border) bg-(--surface)/80 shadow-2xs select-none",
        "group-data-[state=open]:bg-(--surface)",
        className
      )}
    >
      <Avatar size="s" borderRadius="full" className="size-7 bg-transparent">
        <AvatarImage src={activeApp?.icon || ""} alt={activeApp?.name || "IRIS"} />
        <AvatarFallback className="text-[10px] font-bold">{activeApp?.name?.[0] || "I"}</AvatarFallback>
      </Avatar>
    </div>
  ) : (
    <div
      className={cn(
        "flex h-12 w-full max-w-60 items-center gap-2.5 rounded-xl border border-(--border) bg-(--surface)/80 ps-2.5 pe-2 text-start shadow-2xs select-none",
        "group-data-[state=open]:bg-(--surface)",
        className
      )}
    >
      <Avatar size="s" borderRadius="full" className="size-8 shrink-0 bg-transparent">
        <AvatarImage src={activeApp?.icon || ""} alt={activeApp?.name || "IRIS"} />
        <AvatarFallback className="text-xs font-bold">{activeApp?.name?.[0] || "I"}</AvatarFallback>
      </Avatar>

      <div className="flex min-w-0 flex-1 flex-col justify-center">
        <Text
          as="span"
          size="m"
          weight="bold"
          suppressHydrationWarning
          className={cn(
            "min-w-0 truncate text-[15px] leading-tight tracking-tight",
            activeApp?.gradient ? "bg-clip-text text-transparent" : !activeApp?.color && "text-indigo-500"
          )}
          style={activeApp?.gradient ? { backgroundImage: activeApp.gradient } : activeApp?.color ? { color: activeApp.color } : undefined}
        >
          {activeApp?.name || "IRIS"}
        </Text>
        {activeApp?.descriptionShort && (
          <span className="mt-0.5 truncate text-[11px] leading-none font-medium text-muted-foreground">
            {activeApp.descriptionShort}
          </span>
        )}
      </div>

      <span
        aria-hidden="true"
        className="ms-auto flex size-6 shrink-0 items-center justify-center rounded-lg text-muted-foreground group-data-[state=open]:bg-foreground/5 group-data-[state=open]:text-foreground"
      >
        <IconSelector className="size-3.5" />
      </span>
    </div>
  )

  const trigger = (
    <PopoverTrigger
      variant="ghost"
      aria-label={activeApp?.name || "IRIS"}
      className={cn(
        "group cursor-pointer border-0 bg-transparent p-0 hover:bg-transparent focus-visible:ring-0",
        isCollapsed ? "mx-auto flex size-10 items-center justify-center rounded-xl" : "h-12 w-full max-w-60 rounded-xl"
      )}
    >
      {triggerCard}
    </PopoverTrigger>
  )

  return (
    <Popover open={open} onOpenChange={setOpen}>
      {isCollapsed ? (
        <Tooltip delayDuration={150}>
          <TooltipTrigger>{trigger}</TooltipTrigger>
          <TooltipContent side={popoverSide} className="flex flex-col gap-0.5">
            <span className="font-semibold">{activeApp?.name || "IRIS"}</span>
            {activeApp?.descriptionShort && <span className="text-[11px] text-muted-foreground">{activeApp.descriptionShort}</span>}
          </TooltipContent>
        </Tooltip>
      ) : (
        trigger
      )}

      <PopoverContent
        side={popoverSide}
        align="start"
        offset={10}
        effect="frost"
        className="z-[70]! w-72 overflow-hidden rounded-2xl border border-(--border) p-2 shadow-xl"
      >
        {/* Switcher header */}
        <div className="flex items-center gap-1.5 px-2 pt-1 pb-2">
          <IconApps className="size-3.5 text-muted-foreground" />
          <span className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">{tApp("applications")}</span>
        </div>

        {/* App list */}
        <div className="flex flex-col gap-1">
          {visibleApps.map((app) => {
            const isActive = activeApp?.id === app.id

            return (
              <Link
                key={app.id}
                href={app.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl border px-2.5 py-2 text-start",
                  isActive
                    ? "border-(--border) bg-(--surface)/90 shadow-2xs"
                    : "border-transparent"
                )}
              >
                <span className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full">
                  {renderIrisAppIcon(app, "size-full")}
                </span>

                <div className="flex min-w-0 flex-1 flex-col">
                  <span
                    className={cn(
                      "truncate text-sm leading-tight font-semibold",
                      isActive && app.gradient ? "bg-clip-text text-transparent" : "text-foreground"
                    )}
                    style={isActive && app.gradient ? { backgroundImage: app.gradient } : undefined}
                  >
                    {app.name}
                  </span>
                  {app.descriptionShort && (
                    <span className="mt-0.5 truncate text-[11px] leading-tight text-muted-foreground">
                      {app.descriptionShort}
                    </span>
                  )}
                </div>
              </Link>
            )
          })}
        </div>
      </PopoverContent>
    </Popover>
  )
}

export default IrisAppMenu
