"use client"

import React, { useState, useEffect, useMemo } from "react"
import dynamic from "next/dynamic"
import { useTranslations } from "next-intl"
import {
  Dialog,
  DialogDescription,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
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
} from "@tabler/icons-react"
import { cn } from "@workspace/ui/lib/utils"
import { hasPermission, IRISFlags } from "@NamelessLiberty/permissions"
import { useUser } from "@/context/user-context"

// Account Tabs (lazy-loaded on demand)
const ProfileSettingsTab = dynamic(
  () =>
    import("./settings-tabs/account/profile-tab").then(
      (m) => m.ProfileSettingsTab
    ),
  { ssr: false }
)
const InfoSettingsTab = dynamic(
  () =>
    import("./settings-tabs/account/info-tab").then((m) => m.InfoSettingsTab),
  { ssr: false }
)
const SecuritySettingsTab = dynamic(
  () =>
    import("./settings-tabs/account/security-tab").then(
      (m) => m.SecuritySettingsTab
    ),
  { ssr: false }
)
const ApiKeysSettingsTab = dynamic(
  () =>
    import("./settings-tabs/account/api-keys-tab").then(
      (m) => m.ApiKeysSettingsTab
    ),
  { ssr: false }
)
const ConnectionsSettingsTab = dynamic(
  () =>
    import("./settings-tabs/account/connections-tab").then(
      (m) => m.ConnectionsSettingsTab
    ),
  { ssr: false }
)
const PrivacySettingsTab = dynamic(
  () =>
    import("./settings-tabs/account/privacy-tab").then(
      (m) => m.PrivacySettingsTab
    ),
  { ssr: false }
)
const OAuthAppsSettingsTab = dynamic(
  () =>
    import("./settings-tabs/account/oauth-apps-tab").then(
      (m) => m.OAuthAppsSettingsTab
    ),
  { ssr: false }
)
const AuthorizedAppsSettingsTab = dynamic(
  () =>
    import("./settings-tabs/account/authorized-apps-tab").then(
      (m) => m.AuthorizedAppsSettingsTab
    ),
  { ssr: false }
)
// @app:akaromi:start
const PassSettingsTab = dynamic(
  () =>
    import("@NamelessLiberty/akaromi/settings/pass-tab").then(
      (m) => m.PassSettingsTab
    ),
  { ssr: false }
)
// @app:akaromi:end

// Customization Tabs
const AppearanceSettingsTab = dynamic(
  () =>
    import("./settings-tabs/customization/appearance-tab").then(
      (m) => m.AppearanceSettingsTab
    ),
  { ssr: false }
)
const SidebarSettingsTab = dynamic(
  () =>
    import("./settings-tabs/customization/sidebar-tab").then(
      (m) => m.SidebarSettingsTab
    ),
  { ssr: false }
)
const DockSettingsTab = dynamic(
  () =>
    import("./settings-tabs/customization/dock-tab").then(
      (m) => m.DockSettingsTab
    ),
  { ssr: false }
)
// @app:borealis:start
const MediaPreferencesSettingsTab = dynamic(
  () =>
    import("@NamelessLiberty/borealis/settings/media-preferences-tab").then(
      (m) => m.MediaPreferencesSettingsTab
    ),
  { ssr: false }
)
const ListsImportSettingsTab = dynamic(
  () =>
    import("@NamelessLiberty/borealis/settings/lists/lists-import-tab").then(
      (m) => m.ListsImportSettingsTab
    ),
  { ssr: false }
)
const ListsExportSettingsTab = dynamic(
  () =>
    import("@NamelessLiberty/borealis/settings/lists/lists-export-tab").then(
      (m) => m.ListsExportSettingsTab
    ),
  { ssr: false }
)
// @app:borealis:end

// Email Tabs
const EmailAccountsSettingsTab = dynamic(
  () =>
    import("./settings-tabs/email/email-accounts-tab").then(
      (m) => m.EmailAccountsSettingsTab
    ),
  { ssr: false }
)

// @app:kiroshi:start
const SearchSettingsTab = dynamic(
  () =>
    import("@NamelessLiberty/kiroshi/settings/search-tab").then(
      (m) => m.SearchSettingsTab
    ),
  { ssr: false }
)
// @app:kiroshi:end

// Tauri App Tab
const AppSettingsTab = dynamic(
  () => import("./settings-tabs/tauri/app-tab").then((m) => m.AppSettingsTab),
  { ssr: false }
)

// Server Tab (Admin only)
const ServerSettingsTab = dynamic(
  () =>
    import("./settings-tabs/server/server-tab").then(
      (m) => m.ServerSettingsTab
    ),
  { ssr: false }
)

import { useIsMobile } from "@workspace/ui/hooks/use-mobile"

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

function renderTabContent(
  category: IrisSettingsCategory,
  onOpenChange: (open: boolean) => void,
  setFooterContent: (node: React.ReactNode | null) => void
) {
  switch (category) {
    case "profile":
      return (
        <ProfileSettingsTab
          onOpenChange={onOpenChange}
          setFooterContent={setFooterContent}
        />
      )
    case "info":
      return (
        <InfoSettingsTab
          onOpenChange={onOpenChange}
          setFooterContent={setFooterContent}
        />
      )
    case "security":
      return (
        <SecuritySettingsTab
          onOpenChange={onOpenChange}
          setFooterContent={setFooterContent}
        />
      )
    // @app:akaromi:start
    case "pass":
      return (
        <PassSettingsTab
          onOpenChange={onOpenChange}
          setFooterContent={setFooterContent}
        />
      )
    // @app:akaromi:end
    case "apiKeys":
      return (
        <ApiKeysSettingsTab
          onOpenChange={onOpenChange}
          setFooterContent={setFooterContent}
        />
      )
    case "connections":
      return (
        <ConnectionsSettingsTab
          onOpenChange={onOpenChange}
          setFooterContent={setFooterContent}
        />
      )
    case "privacy":
      return (
        <PrivacySettingsTab
          onOpenChange={onOpenChange}
          setFooterContent={setFooterContent}
        />
      )
    case "oauthApps":
      return (
        <OAuthAppsSettingsTab
          onOpenChange={onOpenChange}
          setFooterContent={setFooterContent}
        />
      )
    case "authorizedApps":
      return (
        <AuthorizedAppsSettingsTab
          onOpenChange={onOpenChange}
          setFooterContent={setFooterContent}
        />
      )
    case "appearance":
      return (
        <AppearanceSettingsTab
          onOpenChange={onOpenChange}
          setFooterContent={setFooterContent}
        />
      )
    case "sidebar":
      return (
        <SidebarSettingsTab
          onOpenChange={onOpenChange}
          setFooterContent={setFooterContent}
        />
      )
    case "dock":
      return (
        <DockSettingsTab
          onOpenChange={onOpenChange}
          setFooterContent={setFooterContent}
        />
      )
    // @app:borealis:start
    case "mediaPreferences":
      return (
        <MediaPreferencesSettingsTab
          onOpenChange={onOpenChange}
          setFooterContent={setFooterContent}
        />
      )
    case "import":
      return (
        <ListsImportSettingsTab
          onOpenChange={onOpenChange}
          setFooterContent={setFooterContent}
        />
      )
    case "export":
      return (
        <ListsExportSettingsTab
          onOpenChange={onOpenChange}
          setFooterContent={setFooterContent}
        />
      )
    // @app:borealis:end
    case "accounts":
      return (
        <EmailAccountsSettingsTab
          onOpenChange={onOpenChange}
          setFooterContent={setFooterContent}
        />
      )
    // @app:kiroshi:start
    case "search":
      return (
        <SearchSettingsTab
          onOpenChange={onOpenChange}
          setFooterContent={setFooterContent}
        />
      )
    // @app:kiroshi:end
    case "app":
      return <AppSettingsTab />
    case "server":
      return (
        <ServerSettingsTab
          onOpenChange={onOpenChange}
          setFooterContent={setFooterContent}
        />
      )
    default:
      return null
  }
}

export interface IrisSettingsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultCategory?: IrisSettingsCategory | null
}

export function IrisSettingsModal({
  open,
  onOpenChange,
  defaultCategory = "profile",
}: IrisSettingsModalProps): React.JSX.Element {
  const t = useTranslations("navigation.settings")
  const { user } = useUser()
  const isAdmin = hasPermission(
    user?.permissions ?? null,
    IRISFlags.ADMINISTRATOR
  )
  const isMobile = useIsMobile()
  const [isTauri, setIsTauri] = useState(false)

  useEffect(() => {
    setIsTauri(
      typeof window !== "undefined" &&
        Boolean((window as unknown as { __TAURI__?: unknown }).__TAURI__)
    )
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
      {
        id: "mediaPreferences",
        name: t("tabs.media"),
        icon: IconMovie,
        group: t("groups.customization"),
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

  const [desktopCategory, setDesktopCategory] = useState<IrisSettingsCategory>(
    defaultCategory || "profile"
  )
  const [mobileCategory, setMobileCategory] =
    useState<IrisSettingsCategory | null>(null)
  const [footerContent, setFooterContent] = useState<React.ReactNode | null>(
    null
  )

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

  const activeMobileItem = mobileCategory
    ? (navItems.find((item) => item.id === mobileCategory) ?? null)
    : null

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
    <Dialog
      isOpen={open}
      onOpenChange={onOpenChange}
      showCloseButton={false}
      isDismissable={false}
      className="inset-0 top-0 left-0 h-full max-h-none w-full max-w-none translate-x-0 translate-y-0 gap-0 overflow-hidden rounded-none p-0 sm:fixed sm:inset-auto sm:start-1/2 sm:top-1/2 sm:h-[90vh] sm:max-h-[90vh] sm:w-[85vw] sm:max-w-[85vw] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl [&>[data-slot=dialog]]:flex [&>[data-slot=dialog]]:h-full [&>[data-slot=dialog]]:min-h-0 [&>[data-slot=dialog]]:flex-col [&>[data-slot=dialog]]:overflow-hidden"
    >
      <DialogTitle className="sr-only">{t("title")}</DialogTitle>
      <DialogDescription className="sr-only">
        {t("description")}
      </DialogDescription>

      {/* ========================================================================= */}
      {/* 1. DESKTOP VIEW (md:flex) -> Left Sidebar + Right Tab Content            */}
      {/* ========================================================================= */}
      <div className="relative hidden h-full min-h-0 w-full flex-row overflow-hidden rounded-3xl border border-border bg-background md:flex">
        {/* Left Sidebar */}
        <aside className="flex h-full min-h-0 w-60 min-w-56 shrink-0 flex-col border-r border-border/60 bg-card/60">
          <div className="no-scrollbar flex-1 space-y-3 overflow-y-auto p-3">
            {groupedNavItems.map((group) => (
              <div key={group.group} className="space-y-0.5">
                <div className="px-3 py-1 text-[10px] font-bold tracking-wider text-muted-foreground/75 uppercase">
                  {group.group}
                </div>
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
                          "group flex w-full cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-start text-xs font-medium transition-all",
                          isSelected
                            ? "border-primary/30 bg-primary/15 font-semibold text-primary shadow-2xs"
                            : "border-transparent text-muted-foreground hover:bg-primary/10 hover:text-primary"
                        )}
                      >
                        <Icon
                          className={cn(
                            "size-4 shrink-0 transition-colors",
                            isSelected
                              ? "text-primary"
                              : "text-primary/75 group-hover:text-primary"
                          )}
                        />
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
        <main className="flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-background">
          {/* Active Tab Scrollable Content */}
          <div className="no-scrollbar flex-1 overflow-y-auto p-6">
            <div className="h-full w-full">
              {!isMobile &&
                renderTabContent(
                  desktopCategory,
                  onOpenChange,
                  setFooterContent
                )}
            </div>
          </div>

          {/* Desktop Pinned Footer */}
          <footer className="flex w-full shrink-0 items-center justify-between gap-3 border-t border-border/60 bg-card/40 px-6 py-3">
            <div className="flex min-w-0 flex-1 items-center justify-between">
              {footerContent ? (
                footerContent
              ) : (
                <div className="flex items-center gap-2">
                  <Badge
                    variant="outline"
                    className="h-4 px-1.5 py-0 text-[10px]"
                  >
                    IRIS
                  </Badge>
                </div>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="cursor-pointer rounded-xl text-xs"
                onPress={() => onOpenChange(false)}
              >
                {t("close")}
              </Button>
            </div>
          </footer>
        </main>
      </div>

      {/* ========================================================================= */}
      {/* 2. MOBILE VIEW (md:hidden) -> Discord Mobile Drilldown Navigation         */}
      {/* ========================================================================= */}
      <div className="flex h-full min-h-0 w-full flex-col overflow-hidden rounded-none border-0 bg-background md:hidden">
        {/* Mobile Header */}
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-border/60 bg-muted/10 px-4">
          {activeMobileItem ? (
            <div className="flex min-w-0 items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onPress={() => setMobileCategory(null)}
                className="-ml-2 shrink-0 cursor-pointer gap-1.5 rounded-xl px-2 text-xs text-muted-foreground hover:text-foreground"
              >
                <IconChevronLeft className="size-4" />
                <span className="font-medium">{t("back")}</span>
              </Button>
              <div className="mx-1 h-4 w-px shrink-0 bg-border/60" />
              <div className="flex min-w-0 items-center gap-1.5 truncate text-xs font-semibold text-foreground">
                <activeMobileItem.icon className="size-4 shrink-0 text-primary" />
                <span className="truncate">{activeMobileItem.name}</span>
              </div>
            </div>
          ) : (
            <h2 className="text-sm font-bold tracking-tight text-foreground">
              {t("title")}
            </h2>
          )}
        </header>

        {/* Mobile Content Area */}
        <main className="no-scrollbar min-h-0 w-full flex-1 overflow-y-auto overscroll-contain">
          {isMobile && mobileCategory ? (
            /* Sub-View: Active Tab Content */
            <div className="animate-in p-4 duration-200 fade-in slide-in-from-right-4">
              {renderTabContent(mobileCategory, onOpenChange, setFooterContent)}
            </div>
          ) : (
            /* Root View: Grouped List */
            <div className="animate-in space-y-5 p-4 duration-200 fade-in slide-in-from-left-4">
              {groupedNavItems.map((group) => (
                <div key={group.group} className="space-y-2">
                  <div className="px-2 text-[10px] font-bold tracking-wider text-muted-foreground/75 uppercase">
                    {group.group}
                  </div>
                  <div className="divide-y divide-border/40 overflow-hidden rounded-2xl border border-border/60 bg-card/60 shadow-2xs">
                    {group.items.map((item) => {
                      const Icon = item.icon
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setMobileCategory(item.id)
                          }}
                          className="group flex w-full cursor-pointer items-center justify-between px-4 py-3 text-start text-xs font-medium text-foreground transition-all hover:bg-primary/10 hover:text-primary active:bg-primary/15"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <Icon className="size-4.5 shrink-0 text-primary/75 transition-colors group-hover:text-primary" />
                            <span className="truncate">{item.name}</span>
                          </div>
                          <IconChevronRight className="size-4 shrink-0 text-muted-foreground/40 transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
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
          <footer className="flex w-full shrink-0 items-center justify-between gap-2 border-t border-border/60 bg-card/40 px-4 py-3">
            <div className="flex min-w-0 flex-1 items-center justify-between">
              {footerContent ? (
                footerContent
              ) : (
                <Badge
                  variant="outline"
                  className="h-4 px-1.5 py-0 text-[10px]"
                >
                  IRIS
                </Badge>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {mobileCategory && !footerContent && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="cursor-pointer rounded-xl text-xs"
                  onPress={() => setMobileCategory(null)}
                >
                  {t("back")}
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                className="cursor-pointer rounded-xl text-xs"
                onPress={() => onOpenChange(false)}
              >
                {t("close")}
              </Button>
            </div>
          </footer>
        )}
      </div>
    </Dialog>
  )
}
