"use client"

import React, { useState, useEffect, useMemo } from "react"
import dynamic from "next/dynamic"
import { useTranslations } from "next-intl"
import { Badge, Button, Dialog, DialogContent, DialogDescription, DialogTitle, cn } from "@NamelessLiberty/hephaestus"
import {
  IconUser,
  IconInfoCircle,
  IconShieldCheck,
  IconShieldLock,
  IconLock,
  IconKey,
  IconLink,
  IconEyeCheck,
  IconPalette,
  IconLayoutSidebar,
  IconDeviceMobile,
  IconFileImport,
  IconFileExport,
  IconDeviceTv,
  IconMovie,
  IconBook,
  IconMail,
  IconChevronLeft,
  IconChevronRight,
  IconWorld,
  IconApps,
  IconSearch,
  IconDeviceDesktop,
  IconServer,
  IconFolders,
} from "@NamelessLiberty/hephaestus/icons"
import { hasPermission, IRISFlags } from "@NamelessLiberty/permissions"
import { useUser } from "@NamelessLiberty/eleuthia/context/user-context"

// Account Tabs (lazy-loaded on demand)
const ProfileSettingsTab = dynamic(() => import("./settings-tabs/account/profile-tab").then((m) => m.ProfileSettingsTab), { ssr: false })
const InfoSettingsTab = dynamic(() => import("./settings-tabs/account/info-tab").then((m) => m.InfoSettingsTab), { ssr: false })
const SecuritySettingsTab = dynamic(() => import("./settings-tabs/account/security-tab").then((m) => m.SecuritySettingsTab), { ssr: false })
const ApiKeysSettingsTab = dynamic(() => import("./settings-tabs/account/api-keys-tab").then((m) => m.ApiKeysSettingsTab), { ssr: false })
const ConnectionsSettingsTab = dynamic(() => import("./settings-tabs/account/connections-tab").then((m) => m.ConnectionsSettingsTab), { ssr: false })
const PrivacySettingsTab = dynamic(() => import("./settings-tabs/account/privacy-tab").then((m) => m.PrivacySettingsTab), { ssr: false })
const OAuthAppsSettingsTab = dynamic(() => import("./settings-tabs/account/oauth-apps-tab").then((m) => m.OAuthAppsSettingsTab), { ssr: false })
const AuthorizedAppsSettingsTab = dynamic(() => import("./settings-tabs/account/authorized-apps-tab").then((m) => m.AuthorizedAppsSettingsTab), { ssr: false })
// @app:akaromi:start
const PassSettingsTab = dynamic(() => import("@NamelessLiberty/akaromi/settings/pass-tab").then((m) => m.PassSettingsTab), { ssr: false })
// @app:akaromi:end

// Customization Tabs
const AppearanceSettingsTab = dynamic(() => import("./settings-tabs/customization/appearance-tab").then((m) => m.AppearanceSettingsTab), { ssr: false })
const SidebarSettingsTab = dynamic(() => import("./settings-tabs/customization/sidebar-tab").then((m) => m.SidebarSettingsTab), { ssr: false })
const DockSettingsTab = dynamic(() => import("./settings-tabs/customization/dock-tab").then((m) => m.DockSettingsTab), { ssr: false })
// @app:borealis:start
const MediaPreferencesSettingsTab = dynamic(() => import("@NamelessLiberty/borealis/settings/media-preferences-tab").then((m) => m.MediaPreferencesSettingsTab), { ssr: false })
const LibrarySettingsTab = dynamic(() => import("@NamelessLiberty/borealis/settings/library/library-settings-tab").then((m) => m.LibrarySettingsTab), { ssr: false })
const ListsImportSettingsTab = dynamic(() => import("@NamelessLiberty/borealis/settings/lists/lists-import-tab").then((m) => m.ListsImportSettingsTab), { ssr: false })
const ListsExportSettingsTab = dynamic(() => import("@NamelessLiberty/borealis/settings/lists/lists-export-tab").then((m) => m.ListsExportSettingsTab), { ssr: false })
// @app:borealis:end

// Email Tabs
const EmailAccountsSettingsTab = dynamic(() => import("./settings-tabs/email/email-accounts-tab").then((m) => m.EmailAccountsSettingsTab), { ssr: false })

// @app:kiroshi:start
const SearchSettingsTab = dynamic(() => import("@NamelessLiberty/kiroshi/settings/search-tab").then((m) => m.SearchSettingsTab), { ssr: false })
// @app:kiroshi:end

// Tauri App Tab
const AppSettingsTab = dynamic(() => import("./settings-tabs/tauri/app-tab").then((m) => m.AppSettingsTab), { ssr: false })

// Server Tab (Admin only)
const ServerSettingsTab = dynamic(() => import("./settings-tabs/server/server-tab").then((m) => m.ServerSettingsTab), { ssr: false })

import { useDevice } from "@NamelessLiberty/hephaestus"

export type IrisSettingsCategory =
  | "profile"
  | "info"
  | "security"
  | "pass"
  | "apiKeys"
  | "connections"
  | "privacy"
  | "oauthApps"
  | "authorizedApps"
  | "appearance"
  | "sidebar"
  | "dock"
  | "mediaPreferences"
  | "library"
  | "import"
  | "export"
  | "accounts"
  | "search"
  | "app"
  | "server"

export interface SettingItemMeta {
  id: IrisSettingsCategory
  name: string
  icon: React.ComponentType<{ className?: string }>
  group: string
}

function renderTabContent(category: IrisSettingsCategory, onOpenChange: (open: boolean) => void, setFooterContent: (node: React.ReactNode | null) => void) {
  switch (category) {
    case "profile":
      return <ProfileSettingsTab onOpenChange={onOpenChange} setFooterContent={setFooterContent} />
    case "info":
      return <InfoSettingsTab onOpenChange={onOpenChange} setFooterContent={setFooterContent} />
    case "security":
      return <SecuritySettingsTab onOpenChange={onOpenChange} setFooterContent={setFooterContent} />
    // @app:akaromi:start
    case "pass":
      return <PassSettingsTab onOpenChange={onOpenChange} setFooterContent={setFooterContent} />
    // @app:akaromi:end
    case "apiKeys":
      return <ApiKeysSettingsTab onOpenChange={onOpenChange} setFooterContent={setFooterContent} />
    case "connections":
      return <ConnectionsSettingsTab onOpenChange={onOpenChange} setFooterContent={setFooterContent} />
    case "privacy":
      return <PrivacySettingsTab onOpenChange={onOpenChange} setFooterContent={setFooterContent} />
    case "oauthApps":
      return <OAuthAppsSettingsTab onOpenChange={onOpenChange} setFooterContent={setFooterContent} />
    case "authorizedApps":
      return <AuthorizedAppsSettingsTab onOpenChange={onOpenChange} setFooterContent={setFooterContent} />
    case "appearance":
      return <AppearanceSettingsTab onOpenChange={onOpenChange} setFooterContent={setFooterContent} />
    case "sidebar":
      return <SidebarSettingsTab onOpenChange={onOpenChange} setFooterContent={setFooterContent} />
    case "dock":
      return <DockSettingsTab onOpenChange={onOpenChange} setFooterContent={setFooterContent} />
    // @app:borealis:start
    case "mediaPreferences":
      return <MediaPreferencesSettingsTab onOpenChange={onOpenChange} setFooterContent={setFooterContent} />
    case "library":
      return <LibrarySettingsTab onOpenChange={onOpenChange} setFooterContent={setFooterContent} />
    case "import":
      return <ListsImportSettingsTab onOpenChange={onOpenChange} setFooterContent={setFooterContent} />
    case "export":
      return <ListsExportSettingsTab onOpenChange={onOpenChange} setFooterContent={setFooterContent} />
    // @app:borealis:end
    case "accounts":
      return <EmailAccountsSettingsTab onOpenChange={onOpenChange} setFooterContent={setFooterContent} />
    // @app:kiroshi:start
    case "search":
      return <SearchSettingsTab onOpenChange={onOpenChange} setFooterContent={setFooterContent} />
    // @app:kiroshi:end
    case "app":
      return <AppSettingsTab />
    case "server":
      return <ServerSettingsTab onOpenChange={onOpenChange} setFooterContent={setFooterContent} />
    default:
      return null
  }
}

export interface IrisSettingsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultCategory?: IrisSettingsCategory | null
}

export function IrisSettingsModal({ open, onOpenChange, defaultCategory = "profile" }: IrisSettingsModalProps): React.JSX.Element {
  const t = useTranslations("navigation.settings")
  const { user } = useUser()
  const isAdmin = hasPermission(user?.permissions ?? null, IRISFlags.ADMINISTRATOR)
  const { isMobile } = useDevice()
  const [isTauri, setIsTauri] = useState(false)

  useEffect(() => {
    setIsTauri(typeof window !== "undefined" && Boolean((window as unknown as { __TAURI__?: unknown }).__TAURI__))
  }, [])

  const navItems: SettingItemMeta[] = useMemo(
    () => [
      // Account
      {
        id: "profile",
        name: t("tabs.profile"),
        icon: IconUser,
        group: t("groups.account"),
      },
      {
        id: "info",
        name: t("tabs.info"),
        icon: IconInfoCircle,
        group: t("groups.account"),
      },
      {
        id: "security",
        name: t("tabs.security"),
        icon: IconShieldCheck,
        group: t("groups.account"),
      },
      {
        id: "pass",
        name: t("tabs.pass"),
        icon: IconShieldLock,
        group: t("groups.account"),
      },
      {
        id: "apiKeys",
        name: t("tabs.apiKeys"),
        icon: IconKey,
        group: t("groups.account"),
      },
      {
        id: "connections",
        name: t("tabs.connections"),
        icon: IconLink,
        group: t("groups.account"),
      },
      {
        id: "privacy",
        name: t("tabs.privacy"),
        icon: IconEyeCheck,
        group: t("groups.account"),
      },
      {
        id: "oauthApps",
        name: t("tabs.oauthApps"),
        icon: IconWorld,
        group: t("groups.account"),
      },
      {
        id: "authorizedApps",
        name: t("tabs.authorizedApps"),
        icon: IconApps,
        group: t("groups.account"),
      },

      // Customization
      {
        id: "appearance",
        name: t("tabs.appearance"),
        icon: IconPalette,
        group: t("groups.customization"),
      },
      {
        id: "sidebar",
        name: t("tabs.sidebar"),
        icon: IconLayoutSidebar,
        group: t("groups.customization"),
      },
      {
        id: "dock",
        name: t("tabs.dock"),
        icon: IconDeviceMobile,
        group: t("groups.customization"),
      },
      // Borealis
      {
        id: "library",
        name: "Library",
        icon: IconFolders,
        group: "Borealis",
      },
      {
        id: "mediaPreferences",
        name: t("tabs.media"),
        icon: IconMovie,
        group: "Borealis",
      },

      // Lists
      {
        id: "import",
        name: t("tabs.import"),
        icon: IconFileImport,
        group: t("groups.lists"),
      },
      {
        id: "export",
        name: t("tabs.export"),
        icon: IconFileExport,
        group: t("groups.lists"),
      },

      // Email
      {
        id: "accounts",
        name: t("tabs.accounts"),
        icon: IconMail,
        group: t("groups.email"),
      },

      // Search
      {
        id: "search",
        name: "Search",
        icon: IconSearch,
        group: "Search",
      },

      // Tauri App (only visible inside NamelessLiberty Tauri)
      ...(isTauri
        ? [
            {
              id: "app" as const,
              name: "App",
              icon: IconDeviceDesktop,
              group: "App",
            },
          ]
        : []),

      // Server (Admin only)
      ...(isAdmin
        ? [
            {
              id: "server" as const,
              name: "Server",
              icon: IconServer,
              group: "Server",
            },
          ]
        : []),
    ],
    [t, isTauri, isAdmin]
  )

  const [desktopCategory, setDesktopCategory] = useState<IrisSettingsCategory>(defaultCategory || "profile")
  const [mobileCategory, setMobileCategory] = useState<IrisSettingsCategory | null>(null)
  const [footerContent, setFooterContent] = useState<React.ReactNode | null>(null)

  // When modal opens, reset desktop to default and mobile to root list
  useEffect(() => {
    if (open) {
      setDesktopCategory(defaultCategory || "profile")
      setMobileCategory(null)
    }
  }, [open, defaultCategory])

  useEffect(() => {
    setFooterContent(null)
  }, [desktopCategory, mobileCategory])

  const activeMobileItem = mobileCategory ? (navItems.find((item) => item.id === mobileCategory) ?? null) : null

  const groupedNavItems = useMemo(() => {
    const groups: { group: string; items: SettingItemMeta[] }[] = []
    navItems.forEach((item) => {
      let group = groups.find((g) => g.group === item.group)
      if (!group) {
        group = { group: item.group, items: [] }
        groups.push(group)
      }
      group.items.push(item)
    })
    return groups
  }, [navItems])

  return (
    <Dialog open={open} onOpenChange={onOpenChange} closeOnBackdropClick={false} closeOnEscape={false}>
      <DialogContent className="inset-0 top-0 left-0 translate-x-0 translate-y-0 gap-0 p-0 sm:fixed sm:inset-auto sm:start-1/2 sm:top-1/2 sm:h-[90vh] sm:max-h-[90vh] sm:w-[85vw] sm:max-w-[85vw] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl [&>[data-slot=dialog]]:min-h-0 h-full max-h-none w-full max-w-none overflow-hidden rounded-none [&>[data-slot=dialog]]:flex [&>[data-slot=dialog]]:h-full [&>[data-slot=dialog]]:flex-col [&>[data-slot=dialog]]:overflow-hidden">
        <DialogTitle className="sr-only">{t("title")}</DialogTitle>
        <DialogDescription className="sr-only">{t("description")}</DialogDescription>

        {/* ========================================================================= */}
        {/* 1. DESKTOP VIEW (md:flex) -> Left Sidebar + Right Tab Content            */}
        {/* ========================================================================= */}
        <div className="min-h-0 rounded-3xl md:flex relative hidden h-full w-full flex-row overflow-hidden border border-border bg-background">
          {/* Left Sidebar */}
          <aside className="min-h-0 w-60 min-w-56 flex h-full shrink-0 flex-col border-r border-border/60 bg-(--surface)/60">
            <div className="no-scrollbar space-y-3 p-3 flex-1 overflow-y-auto">
              {groupedNavItems.map((group) => (
                <div key={group.group} className="space-y-0.5">
                  <div className="px-3 py-1 font-bold tracking-wider text-[10px] text-(--color-grey-vibrant)/75 uppercase">{group.group}</div>
                  <div className="space-y-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon
                      const isSelected = desktopCategory === item.id
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setDesktopCategory(item.id)
                          }}
                          className={cn(
                            "group gap-2.5 rounded-xl px-3 py-2 text-xs font-medium flex w-full cursor-pointer items-center border text-start transition-all",
                            isSelected ? "border-primary/30 font-semibold shadow-2xs bg-primary-vibrant/15 text-primary-vibrant" : "border-transparent text-(--color-grey-vibrant) hover:bg-primary-vibrant/10 hover:text-primary-vibrant"
                          )}
                        >
                          <Icon className={cn("size-4 shrink-0 transition-colors", isSelected ? "text-primary-vibrant" : "text-primary-vibrant/75 group-hover:text-primary-vibrant")} />
                          <span className="truncate">{item.name}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          </aside>

          {/* Right Main Content Area */}
          <main className="min-h-0 flex h-full flex-1 flex-col overflow-hidden bg-background">
            {/* Active Tab Scrollable Content */}
            <div className="no-scrollbar p-6 flex-1 overflow-y-auto">
              <div className="h-full w-full">{!isMobile && renderTabContent(desktopCategory, onOpenChange, setFooterContent)}</div>
            </div>

            {/* Desktop Pinned Footer */}
            <footer className="gap-3 px-6 py-3 flex w-full shrink-0 items-center justify-between border-t border-border/60 bg-(--surface)/40">
              <div className="min-w-0 flex flex-1 items-center justify-between">
                {footerContent ? (
                  footerContent
                ) : (
                  <div className="gap-2 flex items-center">
                    <Badge variant="outline">IRIS</Badge>
                  </div>
                )}
              </div>
              <div className="gap-2 flex shrink-0 items-center">
                <Button variant="outline" onClick={() => onOpenChange(false)}>
                  {t("close")}
                </Button>
              </div>
            </footer>
          </main>
        </div>

        {/* ========================================================================= */}
        {/* 2. MOBILE VIEW (md:hidden) -> Discord Mobile Drilldown Navigation         */}
        {/* ========================================================================= */}
        <div className="min-h-0 md:hidden flex h-full w-full flex-col overflow-hidden rounded-none border-0 bg-background">
          {/* Mobile Header */}
          <header className="h-14 px-4 flex shrink-0 items-center justify-between border-b border-border/60 bg-(--accent)/10">
            {activeMobileItem ? (
              <div className="min-w-0 gap-2 flex items-center">
                <Button variant="ghost" onClick={() => setMobileCategory(null)}>
                  <IconChevronLeft className="size-4" />
                  <span className="font-medium">{t("back")}</span>
                </Button>
                <div className="mx-1 h-4 w-px shrink-0 bg-border/60" />
                <div className="min-w-0 gap-1.5 text-xs font-semibold flex items-center truncate text-foreground">
                  <activeMobileItem.icon className="size-4 shrink-0 text-primary-vibrant" />
                  <span className="truncate">{activeMobileItem.name}</span>
                </div>
              </div>
            ) : (
              <h2 className="text-sm font-bold tracking-tight text-foreground">{t("title")}</h2>
            )}
          </header>

          {/* Mobile Content Area */}
          <main className="no-scrollbar min-h-0 w-full flex-1 overflow-y-auto overscroll-contain">
            {isMobile && mobileCategory ? (
              /* Sub-View: Active Tab Content */
              <div className="animate-in p-4 fade-in slide-in-from-right-4 duration-200">{renderTabContent(mobileCategory, onOpenChange, setFooterContent)}</div>
            ) : (
              /* Root View: Grouped List */
              <div className="animate-in space-y-5 p-4 fade-in slide-in-from-left-4 duration-200">
                {groupedNavItems.map((group) => (
                  <div key={group.group} className="space-y-2">
                    <div className="px-2 font-bold tracking-wider text-[10px] text-(--color-grey-vibrant)/75 uppercase">{group.group}</div>
                    <div className="rounded-2xl shadow-2xs divide-y divide-border/40 overflow-hidden border border-border/60 bg-(--surface)/60">
                      {group.items.map((item) => {
                        const Icon = item.icon
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setMobileCategory(item.id)
                            }}
                            className="group px-4 py-3 text-xs font-medium flex w-full cursor-pointer items-center justify-between text-start text-foreground transition-all hover:bg-primary-vibrant/10 hover:text-primary-vibrant active:bg-primary-vibrant/15"
                          >
                            <div className="min-w-0 gap-3 flex items-center">
                              <Icon className="size-4.5 shrink-0 text-primary-vibrant/75 transition-colors group-hover:text-primary-vibrant" />
                              <span className="truncate">{item.name}</span>
                            </div>
                            <IconChevronRight className="size-4 group-hover:translate-x-0.5 shrink-0 text-(--color-grey-vibrant)/40 transition-all group-hover:text-primary-vibrant" />
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </main>

          {/* Mobile Pinned Footer */}
          {isMobile && (
            <footer className="gap-2 px-4 py-3 flex w-full shrink-0 items-center justify-between border-t border-border/60 bg-(--surface)/40">
              <div className="min-w-0 flex flex-1 items-center justify-between">{footerContent ? footerContent : <Badge variant="outline">IRIS</Badge>}</div>
              <div className="gap-2 flex shrink-0 items-center">
                {mobileCategory && !footerContent && (
                  <Button variant="ghost" onClick={() => setMobileCategory(null)}>
                    {t("back")}
                  </Button>
                )}
                <Button variant="outline" onClick={() => onOpenChange(false)}>
                  {t("close")}
                </Button>
              </div>
            </footer>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
