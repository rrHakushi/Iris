"use client"

import * as React from "react"
import { useTheme } from "next-themes"
import {
  Button,
  ButtonGroup,
  SidebarInset,
  useSidebar,
} from "@NamelessLiberty/hephaestus"
import type { ThemeType } from "@NamelessLiberty/hephaestus"
import { IconMoon, IconMoonStars, IconSun } from "@NamelessLiberty/hephaestus/icons"
import { cn } from "@NamelessLiberty/hephaestus"
import { IrisSidebar } from "@/components/navigation/iris-sidebar"
import { useIrisSidebar } from "@/components/navigation/sidebar-provider"
import { useHephaestusSidebarConfig } from "@/config/sidebars/hephaestus-sidebar-config"
import { useSession } from "@NamelessLiberty/eleuthia/context/session-context"
import { filterSidebarConfig } from "@/lib/navigation"

const THEMES: { id: ThemeType; label: string; icon: React.ReactNode }[] = [
  { id: "dark", label: "Dark", icon: <IconMoon className="size-3.5" /> },
  { id: "light", label: "Light", icon: <IconSun className="size-3.5" /> },
  { id: "amoled", label: "AMOLED", icon: <IconMoonStars className="size-3.5" /> },
]

function HephaestusShell({ children }: { children: React.ReactNode }) {
  const { theme: activeTheme, setTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)
  React.useEffect(() => setMounted(true), [])
  const theme: ThemeType =
    mounted &&
    (activeTheme === "dark" || activeTheme === "light" || activeTheme === "amoled")
      ? activeTheme
      : "dark"
  const { data: session } = useSession()
  const rawConfig = useHephaestusSidebarConfig(session)
  const { position } = useIrisSidebar()
  const { state } = useSidebar()

  const isHorizontal = position === "top" || position === "bottom"
  const isRight = position === "right"
  const isTop = position === "top"
  const isBottom = position === "bottom"

  const sidebarConfig = React.useMemo(() => {
    const userPermissions = (session?.user as { permissions?: unknown } | undefined)?.permissions
    return filterSidebarConfig(rawConfig, userPermissions as never)
  }, [rawConfig, session?.user])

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
        <div
          data-theme={theme}
          className={`${theme} min-h-full bg-(--background) text-(--foreground) transition-colors duration-200`}
        >
          <div className="mx-auto max-w-5xl space-y-8 p-6 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-(--border) pb-4">
              <div className="space-y-0.5 text-start">
                <p className="font-mono text-xs tracking-wider text-(--color-primary-vibrant) uppercase">
                  @NamelessLiberty/hephaestus
                </p>
                <h1 className="font-heading text-xl font-semibold">Component Showcase</h1>
              </div>

              <ButtonGroup size="s" variant="outline" aria-label="Showcase theme">
                {THEMES.map((item) => (
                  <Button
                    key={item.id}
                    active={theme === item.id}
                    startIcon={item.icon}
                    onClick={() => setTheme(item.id)}
                  >
                    {item.label}
                  </Button>
                ))}
              </ButtonGroup>
            </div>

            {children}
          </div>
        </div>
        {position === "bottom" && <IrisSidebar initialConfig={sidebarConfig} />}
      </SidebarInset>
      {position === "right" && <IrisSidebar initialConfig={sidebarConfig} />}
    </div>
  )
}

export default function HephaestusLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-svh w-full overflow-hidden">
      <HephaestusShell>{children}</HephaestusShell>
    </div>
  )
}
