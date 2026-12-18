"use client"

import React, { useMemo } from "react"
import { usePathname } from "next/navigation"
import { useSession } from "@NamelessLiberty/eleuthia/context/session-context"
import { useBorealisSidebarConfig } from "@NamelessLiberty/borealis/config/borealis-sidebar-config"
import { IrisSidebar } from "@/components/navigation/iris-sidebar"
import { useIrisSidebar } from "@/components/navigation/sidebar-provider"
import { SidebarInset, useSidebar } from "@NamelessLiberty/hephaestus"
import { filterSidebarConfig } from "@/lib/navigation"
import { cn } from "@NamelessLiberty/hephaestus"

export interface IrisListNavProviderProps {
  children: React.ReactNode
}

export default function IrisListNavProvider({ children }: IrisListNavProviderProps): React.JSX.Element {
  const pathname = usePathname()
  const { data: session } = useSession()
  const rawConfig = useBorealisSidebarConfig(session)
  const { position } = useIrisSidebar()
  const { state } = useSidebar()

  const isWatchPage = Boolean(pathname?.startsWith("/borealis/watch/"))

  const isHorizontal = position === "top" || position === "bottom"
  const isRight = position === "right"
  const isTop = position === "top"
  const isBottom = position === "bottom"

  const sidebarConfig = useMemo(() => {
    const userPermissions = (session?.user as any)?.permissions
    return filterSidebarConfig(rawConfig, userPermissions)
  }, [rawConfig, session?.user])

  if (isWatchPage) {
    return <div className="fixed inset-0 z-40 overflow-hidden bg-black text-white">{children}</div>
  }

  return (
    <div className={cn("flex size-full overflow-hidden bg-(--surface) text-(--foreground)", isHorizontal ? "flex-col" : "flex-row")}>
      {position === "left" && <IrisSidebar initialConfig={sidebarConfig} />}
      <SidebarInset
        className={cn(
          "no-scrollbar flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto bg-background pt-0 md:border md:border-border",
          isRight && (state === "collapsed" ? "md:m-2 md:rounded-2xl md:shadow-sm" : "md:m-2 md:me-0 md:rounded-2xl md:shadow-sm"),
          isTop && "md:m-2 md:w-[calc(100%-1rem)] md:rounded-2xl md:shadow-sm",
          isBottom && "md:m-2 md:w-[calc(100%-1rem)] md:rounded-2xl md:shadow-sm"
        )}
      >
        {position === "top" && <IrisSidebar initialConfig={sidebarConfig} />}
        {children}
        {position === "bottom" && <IrisSidebar initialConfig={sidebarConfig} />}
      </SidebarInset>
      {position === "right" && <IrisSidebar initialConfig={sidebarConfig} />}
    </div>
  )
}
