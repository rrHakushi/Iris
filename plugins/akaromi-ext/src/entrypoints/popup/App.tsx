import React, { useCallback, useEffect, useState } from "react"
import { browser } from "wxt/browser"
import {
  Button,
  Card,
  CardContent,
  Dropdown,
  DropdownContent,
  DropdownItem,
  DropdownLabel,
  DropdownTrigger,
  Input,
  PasswordInput,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Sheet,
  SheetContent,
  Switch,
  Text,
} from "@NamelessLiberty/hephaestus"
import {
  IconArrowLeft,
  IconArrowsSort,
  IconCheck,
  IconLock,
  IconLogout,
  IconPlus,
  IconRefresh,
  IconSearch,
  IconSettings,
} from "@NamelessLiberty/hephaestus/icons"
import { PassProvider, usePass } from "@NamelessLiberty/akaromi/context/pass-context"
import { AkaromiVaultView, SORT_OPTIONS } from "@NamelessLiberty/akaromi/components/akaromi-vault-view"
import { PassCipherModal } from "@NamelessLiberty/akaromi/components/pass-cipher-modal"
import { UnlockVault } from "@NamelessLiberty/akaromi/components/unlock-vault"
import { IrisSidebarUserCard } from "@/components/navigation/iris-sidebar-user-card"
import { LoginCard } from "@NamelessLiberty/eleuthia/auth/login-card"
import { toast } from "sonner"
import { clearRestoredMfaParams, setExtPathname, setRestoredMfaParams, usePathname } from "../../shims/next-navigation"
import { ExtensionEncryptionProvider } from "../../shims/encryption-context"
import { MFA_DRAFT_KEY } from "../../shims/session-context"
import { DEFAULT_SERVER_URL } from "../../lib/api"
import { ToolsView } from "./components/ToolsView"

type ThemeMode = "system" | "dark" | "amoled" | "light"
type AuthStage = "loading" | "login" | "locked" | "unlocked"
type MainTab = "vault" | "tools"

function applyThemeToDom(mode: ThemeMode) {
  const root = document.documentElement
  root.classList.remove("light", "dark", "amoled")
  const resolved = mode === "system" ? (window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark") : mode
  root.setAttribute("data-theme", resolved)
  root.classList.add(resolved)
}

function resolveAssetUrl(url: string | null | undefined, serverUrl: string): string | undefined {
  if (!url || typeof url !== "string") return undefined
  const trimmed = url.trim()
  if (!trimmed || trimmed === "none") return undefined
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("data:") || trimmed.startsWith("blob:")) {
    return trimmed
  }
  if (trimmed.startsWith("/")) {
    try {
      const origin = new URL(serverUrl).origin
      return `${origin}${trimmed}`
    } catch {
      return undefined
    }
  }
  return undefined
}

function getFilterFromPath(pathname: string): string {
  const clean = pathname.replace(/\/+$/, "")
  if (clean === "/akaromi/vault" || !clean.startsWith("/akaromi/vault/")) return "all"
  return clean.slice("/akaromi/vault/".length) || "all"
}

function ExtHeader({
  mainTab,
  setMainTab,
  onOpenDrawer,
  onOpenNew,
  showVaultActions,
}: {
  mainTab: MainTab
  setMainTab: (tab: MainTab) => void
  onOpenDrawer: () => void
  onOpenNew: () => void
  showVaultActions: boolean
}) {
  const pass = usePass()

  return (
    <header className="flex items-center justify-between gap-2 border-b border-border bg-surface px-3 py-2">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenDrawer}
          title="Open menu"
          className="rounded-md p-0.5 transition hover:opacity-80"
        >
          <img src="/icons/icon-128.png" alt="Akaromi" className="h-6 w-6 rounded-md" />
        </button>
        <div className="flex items-center gap-0.5 rounded-md border border-border bg-surface-elevated p-0.5">
          <Button size="s" variant={mainTab === "vault" ? "primary" : "ghost"} onClick={() => setMainTab("vault")} className="h-6 px-2.5 text-xs">
            Vault
          </Button>
          <Button size="s" variant={mainTab === "tools" ? "primary" : "ghost"} onClick={() => setMainTab("tools")} className="h-6 px-2.5 text-xs">
            Tools
          </Button>
        </div>
      </div>

      {showVaultActions ? (
        <div className="relative flex-1">
          <IconSearch className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={pass.searchQuery}
            onChange={(e) => pass.setSearchQuery(e.target.value)}
            placeholder="Search in all items (e.g. user:, domain:)..."
            className="h-7 pl-8 text-xs"
          />
        </div>
      ) : (
        <div className="flex-1" />
      )}

      {showVaultActions && (
        <div className="flex items-center gap-1">
          <Dropdown>
            <DropdownTrigger variant="outline" size="s" className="h-7 px-2" aria-label="Sort items" title="Sort items">
              <IconArrowsSort className="h-3.5 w-3.5" />
            </DropdownTrigger>
            <DropdownContent align="end" className="w-60">
              <DropdownLabel>Sort By</DropdownLabel>
              {SORT_OPTIONS.map((opt) => (
                <DropdownItem key={opt.id} onSelect={() => pass.setSortOption(opt.id)} className="justify-between">
                  <span>{opt.label}</span>
                  {pass.sortOption === opt.id && <IconCheck className="size-3.5 shrink-0" />}
                </DropdownItem>
              ))}
            </DropdownContent>
          </Dropdown>

          <Button size="s" onClick={onOpenNew} className="h-7 px-2 text-xs" title="Add entry">
            <IconPlus className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}
    </header>
  )
}

function ExtDrawerSheet({
  open,
  onOpenChange,
  user,
  serverUrl,
  onServerUrlChange,
  theme,
  onThemeChange,
  autoLockMinutes,
  onAutoLockChange,
  pinUnlockEnabled,
  onPinStateChange,
  onLock,
  onLogout,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  user: any
  serverUrl: string
  onServerUrlChange: (url: string) => void
  theme: ThemeMode
  onThemeChange: (mode: ThemeMode) => Promise<void>
  autoLockMinutes: number
  onAutoLockChange: (minutes: number) => Promise<void>
  pinUnlockEnabled: boolean
  onPinStateChange: (enabled: boolean) => void
  onLock: () => Promise<void>
  onLogout: () => Promise<void>
}) {
  const pass = usePass()
  const [view, setView] = useState<"menu" | "settings">("menu")
  const [syncing, setSyncing] = useState(false)
  const [showPinForm, setShowPinForm] = useState(false)
  const [newPin, setNewPin] = useState("")
  const [confirmPin, setConfirmPin] = useState("")
  const [pinError, setPinError] = useState<string | null>(null)
  const [savingPin, setSavingPin] = useState(false)
  const [draftServerUrl, setDraftServerUrl] = useState(serverUrl)
  const [savingServer, setSavingServer] = useState(false)

  useEffect(() => {
    setDraftServerUrl(serverUrl)
  }, [serverUrl])

  useEffect(() => {
    if (!open) {
      setView("menu")
      setShowPinForm(false)
      setNewPin("")
      setConfirmPin("")
      setPinError(null)
    }
  }, [open])

  const profile = user?.customization?.profile
  const manifest = browser.runtime?.getManifest?.()

  const handleSavePin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (newPin.length < 4 || newPin.length > 12) {
      setPinError("PIN must be between 4 and 12 characters")
      return
    }
    if (newPin !== confirmPin) {
      setPinError("PINs do not match")
      return
    }
    setSavingPin(true)
    setPinError(null)
    try {
      const res = (await browser.runtime.sendMessage({
        action: "SETUP_PIN_UNLOCK",
        payload: { pin: newPin },
      })) as { success?: boolean; error?: string }
      if (!res?.success) {
        setPinError(res?.error || "Failed to set PIN")
        return
      }
      onPinStateChange(true)
      setShowPinForm(false)
      setNewPin("")
      setConfirmPin("")
      toast.success("PIN unlock enabled")
    } catch (err) {
      setPinError(err instanceof Error ? err.message : "Failed to set PIN")
    } finally {
      setSavingPin(false)
    }
  }

  const handleTogglePin = async (checked: boolean) => {
    if (checked) {
      setShowPinForm(true)
      setPinError(null)
      setNewPin("")
      setConfirmPin("")
      return
    }
    const res = (await browser.runtime.sendMessage({ action: "DISABLE_PIN_UNLOCK" })) as { success?: boolean; error?: string }
    if (res?.success) {
      onPinStateChange(false)
      setShowPinForm(false)
      toast.success("PIN unlock disabled")
    } else {
      toast.error(res?.error || "Failed to disable PIN unlock")
    }
  }

  const handleSaveServerUrl = async () => {
    const trimmed = draftServerUrl.trim()
    if (!trimmed) return
    setSavingServer(true)
    try {
      const res = (await browser.runtime.sendMessage({
        action: "SET_SERVER_URL",
        payload: { serverUrl: trimmed },
      })) as { success?: boolean; serverUrl?: string; error?: string }
      if (!res?.success) {
        toast.error(res?.error || "Invalid server URL")
        return
      }
      const nextUrl = res.serverUrl || trimmed
      onServerUrlChange(nextUrl)
      if (nextUrl !== serverUrl) {
        onOpenChange(false)
        await onLogout()
        toast.success("Server URL updated — please sign in")
      } else {
        toast.success("Server URL saved")
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Invalid server URL")
    } finally {
      setSavingServer(false)
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="flex w-[320px] flex-col gap-3 p-3">
        <div className="flex min-h-7 items-center gap-2 pr-8">
          {view === "settings" ? (
            <Button size="s" variant="ghost" className="h-7 gap-1.5 px-2" onClick={() => setView("menu")}>
              <IconArrowLeft className="h-3.5 w-3.5" />
              <span className="text-xs font-semibold">Settings</span>
            </Button>
          ) : (
            <div className="flex items-center gap-2 px-1">
              <img src="/icons/icon-128.png" alt="Akaromi" className="h-4 w-4 rounded-sm" />
              <Text size="xs" weight="semibold" variant="dim">
                Akaromi
              </Text>
            </div>
          )}
        </div>

        {view === "menu" ? (
          <>
            <IrisSidebarUserCard
              username={user?.username}
              email={user?.email}
              displayName={profile?.displayName || user?.name || user?.username}
              displayNameStyle={profile?.displayNameStyle}
              avatarUrl={resolveAssetUrl(profile?.avatarUrl || user?.avatar, serverUrl)}
              avatarFrame={resolveAssetUrl(profile?.avatarFrame, serverUrl)}
              nameplateUrl={resolveAssetUrl(profile?.nameplate, serverUrl)}
              sidebarCardBackgroundUrl={resolveAssetUrl(profile?.banner, serverUrl)}
              showEmail={true}
              showChevrons={false}
            />

            <div className="flex flex-1 flex-col gap-1 pt-1">
              <Button size="s" variant="ghost" className="justify-start gap-2" onClick={() => setView("settings")}>
                <IconSettings className="h-4 w-4" />
                <span>Settings</span>
              </Button>
              <Button
                size="s"
                variant="ghost"
                className="justify-start gap-2"
                disabled={syncing}
                onClick={async () => {
                  setSyncing(true)
                  try {
                    await pass.refreshData()
                    toast.success("Vault synced")
                    onOpenChange(false)
                  } catch {
                    toast.error("Failed to sync vault")
                  } finally {
                    setSyncing(false)
                  }
                }}
              >
                <IconRefresh className={`h-4 w-4 ${syncing ? "animate-spin" : ""}`} />
                <span>{syncing ? "Syncing..." : "Sync"}</span>
              </Button>
              <Button
                size="s"
                variant="ghost"
                className="justify-start gap-2"
                onClick={async () => {
                  onOpenChange(false)
                  await onLock()
                }}
              >
                <IconLock className="h-4 w-4" />
                <span>Lock</span>
              </Button>
              <Button
                size="s"
                variant="ghost"
                className="justify-start gap-2 text-destructive hover:text-destructive"
                onClick={async () => {
                  onOpenChange(false)
                  await onLogout()
                }}
              >
                <IconLogout className="h-4 w-4" />
                <span>Logout</span>
              </Button>
            </div>

            {manifest?.version && (
              <Text size="xs" variant="dim" className="px-1 pt-2 text-[11px]">
                {manifest.name || "Akaromi"} v{manifest.version}
              </Text>
            )}
          </>
        ) : (
          <div className="flex flex-1 flex-col gap-4 overflow-y-auto pr-0.5">
            <div className="flex flex-col gap-1.5">
              <Text size="xs" weight="semibold" variant="dim">
                Appearance
              </Text>
              <Card className="p-3">
                <div className="flex flex-col gap-2">
                  <div>
                    <Text size="xs" weight="semibold">
                      Theme
                    </Text>
                    <Text size="xs" variant="dim" className="text-[11px]">
                      Hephaestus color scheme for popup
                    </Text>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {(["system", "dark", "amoled", "light"] as ThemeMode[]).map((m) => (
                      <Button key={m} size="s" variant={theme === m ? "primary" : "outline"} onClick={() => onThemeChange(m)} className="h-7 px-1 text-[11px] capitalize">
                        {m === "amoled" ? "AMOLED" : m}
                      </Button>
                    ))}
                  </div>
                </div>
              </Card>
            </div>

            <div className="flex flex-col gap-1.5">
              <Text size="xs" weight="semibold" variant="dim">
                Security & Locking
              </Text>
              <Card className="flex flex-col gap-3 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <Text size="xs" weight="semibold">
                      Auto-lock Vault
                    </Text>
                    <Text size="xs" variant="dim" className="text-[11px]">
                      Lock after inactivity
                    </Text>
                  </div>
                  <Select value={String(autoLockMinutes)} onValueChange={(v) => void onAutoLockChange(Number(v))}>
                    <SelectTrigger size="s" className="w-[110px] text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1 minute</SelectItem>
                      <SelectItem value="5">5 minutes</SelectItem>
                      <SelectItem value="15">15 minutes</SelectItem>
                      <SelectItem value="60">1 hour</SelectItem>
                      <SelectItem value="0">Never</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-3">
                  <div className="min-w-0">
                    <Text size="xs" weight="semibold">
                      PIN Unlock
                    </Text>
                    <Text size="xs" variant="dim" className="text-[11px]">
                      Unlock faster with a PIN
                    </Text>
                  </div>
                  <Switch size="s" checked={pinUnlockEnabled || showPinForm} onCheckedChange={handleTogglePin} />
                </div>

                {pinUnlockEnabled && !showPinForm && (
                  <Button
                    size="s"
                    variant="outline"
                    className="h-7 w-full text-xs"
                    onClick={() => {
                      setShowPinForm(true)
                      setPinError(null)
                      setNewPin("")
                      setConfirmPin("")
                    }}
                  >
                    Change PIN
                  </Button>
                )}

                {showPinForm && (
                  <form onSubmit={handleSavePin} className="flex flex-col gap-2 border-t border-border/60 pt-2">
                    <PasswordInput
                      value={newPin}
                      onChange={(e) => setNewPin(e.target.value)}
                      placeholder="New PIN (4-12 digits)"
                      maxLength={16}
                      className="h-7 text-xs"
                      autoFocus
                    />
                    <PasswordInput
                      value={confirmPin}
                      onChange={(e) => setConfirmPin(e.target.value)}
                      placeholder="Confirm PIN"
                      maxLength={16}
                      className="h-7 text-xs"
                    />
                    {pinError && (
                      <Text size="xs" className="text-[11px] text-destructive">
                        {pinError}
                      </Text>
                    )}
                    <div className="flex gap-1.5">
                      <Button
                        type="button"
                        size="s"
                        variant="ghost"
                        className="h-7 flex-1 text-xs"
                        onClick={() => {
                          setShowPinForm(false)
                          setPinError(null)
                        }}
                      >
                        Cancel
                      </Button>
                      <Button type="submit" size="s" className="h-7 flex-1 text-xs" disabled={savingPin}>
                        {savingPin ? "Saving..." : "Save PIN"}
                      </Button>
                    </div>
                  </form>
                )}
              </Card>
            </div>

            <div className="flex flex-col gap-1.5">
              <Text size="xs" weight="semibold" variant="dim">
                Connection
              </Text>
              <Card className="p-3">
                <div className="flex flex-col gap-2">
                  <Text size="xs" weight="semibold">
                    Instance Server URL
                  </Text>
                  <div className="flex gap-1.5">
                    <Input
                      type="url"
                      value={draftServerUrl}
                      onChange={(e) => setDraftServerUrl(e.target.value)}
                      placeholder={DEFAULT_SERVER_URL}
                      className="h-7 flex-1 font-mono text-xs"
                    />
                    <Button size="s" variant="outline" className="h-7 px-2.5 text-xs" disabled={savingServer} onClick={handleSaveServerUrl}>
                      Save
                    </Button>
                  </div>
                </div>
              </Card>
            </div>

            {manifest && (
              <div className="flex flex-col gap-1.5">
                <Text size="xs" weight="semibold" variant="dim">
                  About
                </Text>
                <Card className="p-3">
                  <div className="flex items-center gap-2.5">
                    <img src="/icons/icon-48.png" alt="Akaromi" className="h-8 w-8 rounded-lg" />
                    <div className="min-w-0">
                      <Text size="xs" weight="semibold">
                        {manifest.name || "Akaromi"}
                      </Text>
                      <Text size="xs" variant="dim" className="text-[11px]">
                        Version {manifest.version || "1.0.0"}
                      </Text>
                    </div>
                  </div>
                </Card>
              </div>
            )}
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>("amoled")
  const [stage, setStage] = useState<AuthStage>("loading")
  const [mainTab, setMainTab] = useState<MainTab>("vault")
  const [serverUrl, setServerUrl] = useState(DEFAULT_SERVER_URL)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [userInfo, setUserInfo] = useState<any>(null)
  const [autoLockMinutes, setAutoLockMinutes] = useState(15)
  const [pinUnlockEnabled, setPinUnlockEnabled] = useState(false)
  const [unlockMode, setUnlockMode] = useState<"pin" | "password">("password")
  const [pinInput, setPinInput] = useState("")
  const [pinError, setPinError] = useState<string | null>(null)
  const [unlockingPin, setUnlockingPin] = useState(false)
  const [vaultKeyHex, setVaultKeyHex] = useState<string | null>(null)
  const [uiHydrated, setUiHydrated] = useState(false)
  const isUnlockWindow = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("mode") === "unlock"

  const pathname = usePathname()
  const vaultFilter = getFilterFromPath(pathname)

  const refreshStatus = useCallback(async () => {
    const status = (await browser.runtime.sendMessage({ action: "GET_STATUS" })) as {
      isAuthenticated?: boolean
      isUnlocked?: boolean
      serverUrl?: string
      user?: any
      autoLockMinutes?: number
      pinUnlockEnabled?: boolean
    }
    if (status?.serverUrl) setServerUrl(status.serverUrl)
    if (typeof status?.autoLockMinutes === "number") setAutoLockMinutes(status.autoLockMinutes)
    const hasPin = Boolean(status?.pinUnlockEnabled)
    setPinUnlockEnabled(hasPin)
    setUnlockMode(hasPin ? "pin" : "password")
    setUserInfo(status?.user || null)

    if (!status?.isAuthenticated) {
      setVaultKeyHex(null)
      setStage("login")
    } else if (!status.isUnlocked) {
      setVaultKeyHex(null)
      setStage("locked")
    } else {
      if (isUnlockWindow) {
        window.close()
        return
      }
      const keyRes = (await browser.runtime.sendMessage({ action: "GET_VAULT_KEY" })) as { vaultKeyHex?: string | null }
      setVaultKeyHex(keyRes?.vaultKeyHex || null)
      setStage("unlocked")
    }
  }, [isUnlockWindow])

  useEffect(() => {
    browser.storage.local
      .get(["akaromi_theme", "akaromi_ui_state", MFA_DRAFT_KEY])
      .then((s) => {
        const saved = (s.akaromi_theme as ThemeMode) || "amoled"
        setTheme(saved)
        applyThemeToDom(saved)

        const ui = s.akaromi_ui_state as { mainTab?: MainTab; pathname?: string } | undefined
        if (ui?.mainTab) setMainTab(ui.mainTab)
        if (ui?.pathname) setExtPathname(ui.pathname)

        const mfaDraft = s[MFA_DRAFT_KEY] as { mfaTicket?: string; allowedMfaTypes?: string[]; expiresAt?: number } | undefined
        if (mfaDraft?.mfaTicket && (!mfaDraft.expiresAt || mfaDraft.expiresAt > Date.now())) {
          setRestoredMfaParams(mfaDraft.mfaTicket, mfaDraft.allowedMfaTypes || ["totp"])
        } else if (mfaDraft) {
          clearRestoredMfaParams()
          void browser.storage.local.remove([MFA_DRAFT_KEY]).catch(() => {})
        }
      })
      .catch(() => applyThemeToDom("amoled"))
      .finally(() => {
        setUiHydrated(true)
        void refreshStatus()
      })

    const listener = (msg: any) => {
      if (msg?.action === "SESSION_INVALIDATED") {
        clearRestoredMfaParams()
        setStage("login")
        toast.error("Session expired — please sign in again")
      } else if (msg?.action === "VAULT_LOCKED") {
        setStage("locked")
      }
    }
    browser.runtime.onMessage.addListener(listener)
    return () => browser.runtime.onMessage.removeListener(listener)
  }, [refreshStatus])

  useEffect(() => {
    if (!uiHydrated) return
    void browser.storage.local
      .set({
        akaromi_ui_state: { mainTab, pathname },
      })
      .catch(() => {})
  }, [uiHydrated, mainTab, pathname])

  const changeTheme = async (mode: ThemeMode) => {
    setTheme(mode)
    applyThemeToDom(mode)
    await browser.storage.local.set({ akaromi_theme: mode }).catch(() => {})
  }

  if (stage === "loading") {
    return (
      <div className="flex h-full items-center justify-center bg-bg text-muted-foreground">
        <Text size="s">Loading Akaromi...</Text>
      </div>
    )
  }

  if (stage === "login") {
    return (
      <div className="flex h-full w-full items-center justify-center overflow-hidden bg-bg">
        <div className="w-full origin-center scale-[0.92]">
          <LoginCard
            showHero={true}
            showFooter={false}
            showContinueWith={false}
            showPasskey={false}
            showQuickConnect={false}
            showOAuth={false}
            showApiUrl={true}
            apiUrl={serverUrl}
            onApiUrlChange={(next) => {
              setServerUrl(next)
              void browser.runtime.sendMessage({ action: "SET_SERVER_URL", payload: { serverUrl: next } }).catch(() => {})
            }}
            formProps={{
              showSignedInBanner: false,
              onSuccess: () => {
                void refreshStatus()
              },
            }}
          />
        </div>
      </div>
    )
  }

  if (stage === "locked") {
    const handlePinUnlock = async (e: React.FormEvent) => {
      e.preventDefault()
      if (!pinInput || unlockingPin) return
      setUnlockingPin(true)
      setPinError(null)
      try {
        const res = (await browser.runtime.sendMessage({
          action: "UNLOCK_WITH_PIN",
          payload: { pin: pinInput },
        })) as { success?: boolean; error?: string }
        if (!res?.success) {
          setPinError(res?.error || "Incorrect PIN")
          await refreshStatus()
          return
        }
        setPinInput("")
        setPinError(null)
        if (isUnlockWindow) {
          window.close()
          return
        }
        toast.success("Encryption vault unlocked")
        await refreshStatus()
      } catch (err) {
        setPinError(err instanceof Error ? err.message : "Incorrect PIN")
      } finally {
        setUnlockingPin(false)
      }
    }

    return (
      <div className="flex h-full w-full flex-col items-center overflow-y-auto bg-bg p-4">
        <Card className="my-auto w-full max-w-[380px]">
          <CardContent className="flex flex-col gap-3 p-5">
            {pinUnlockEnabled && unlockMode === "pin" ? (
              <form onSubmit={handlePinUnlock} className="space-y-4">
                <PasswordInput
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="Enter PIN..."
                  maxLength={16}
                  autoFocus
                />
                {pinError && (
                  <Text size="xs" className="text-destructive">
                    {pinError}
                  </Text>
                )}
                <Button type="submit" className="w-full" disabled={!pinInput || unlockingPin}>
                  {unlockingPin ? "Unlocking..." : "Unlock with PIN"}
                </Button>
                <button
                  type="button"
                  onClick={() => {
                    setUnlockMode("password")
                    setPinError(null)
                  }}
                  className="w-full text-center text-xs text-muted-foreground hover:text-foreground"
                >
                  Unlock with Account Password
                </button>
              </form>
            ) : (
              <>
                <UnlockVault
                  showHeader={false}
                  onSuccess={() => {
                    if (isUnlockWindow) {
                      window.close()
                      return
                    }
                    void refreshStatus()
                  }}
                />
                {pinUnlockEnabled && (
                  <button
                    type="button"
                    onClick={() => {
                      setUnlockMode("pin")
                      setPinError(null)
                    }}
                    className="text-center text-xs text-muted-foreground hover:text-foreground"
                  >
                    Unlock with PIN instead
                  </button>
                )}
              </>
            )}
            <button
              type="button"
              onClick={async () => {
                await browser.runtime.sendMessage({ action: "LOGOUT" })
                setStage("login")
              }}
              className="text-center text-xs text-muted-foreground hover:text-foreground"
            >
              Log out / Switch account
            </button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <ExtensionEncryptionProvider initialVaultKeyHex={vaultKeyHex}>
      <PassProvider>
        <div className="flex h-full flex-col overflow-hidden bg-bg text-fg">
          <ExtHeader
            mainTab={mainTab}
            setMainTab={setMainTab}
            onOpenDrawer={() => setDrawerOpen(true)}
            onOpenNew={() => setCreateModalOpen(true)}
            showVaultActions={mainTab === "vault"}
          />

          <ExtDrawerSheet
            open={drawerOpen}
            onOpenChange={setDrawerOpen}
            user={userInfo}
            serverUrl={serverUrl}
            onServerUrlChange={setServerUrl}
            theme={theme}
            onThemeChange={changeTheme}
            autoLockMinutes={autoLockMinutes}
            onAutoLockChange={async (m) => {
              setAutoLockMinutes(m)
              await browser.runtime.sendMessage({ action: "SET_AUTO_LOCK", payload: { minutes: m } })
              toast.success("Auto-lock updated")
            }}
            pinUnlockEnabled={pinUnlockEnabled}
            onPinStateChange={(enabled) => {
              setPinUnlockEnabled(enabled)
              setUnlockMode(enabled ? "pin" : "password")
            }}
            onLock={async () => {
              await browser.runtime.sendMessage({ action: "LOCK_VAULT" })
              setUnlockMode(pinUnlockEnabled ? "pin" : "password")
              setPinInput("")
              setPinError(null)
              setStage("locked")
            }}
            onLogout={async () => {
              await browser.runtime.sendMessage({ action: "LOGOUT" })
              setPinUnlockEnabled(false)
              setStage("login")
            }}
          />

          <PassCipherModal open={createModalOpen} onOpenChange={setCreateModalOpen} initialSubtype="login" />

          {mainTab === "tools" ? (
            <ToolsView />
          ) : (
            <div className="akaromi-ext-vault flex flex-1 flex-col overflow-hidden">
              <AkaromiVaultView filter={vaultFilter} hideToolbar={true} />
            </div>
          )}
        </div>
      </PassProvider>
    </ExtensionEncryptionProvider>
  )
}
