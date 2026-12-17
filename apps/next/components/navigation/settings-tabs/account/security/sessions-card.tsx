"use client"

import React, { useState, useEffect, useCallback } from "react"
import { Button, Badge, Input, Spinner, toast } from "@NamelessLiberty/hephaestus"
import { IconCheck, IconDevices, IconDeviceDesktop, IconDeviceMobile, IconDeviceTv, IconBrowser, IconPencil, IconPuzzle, IconTerminal2, IconTrash, IconRefresh, IconLogout, IconX } from "@NamelessLiberty/hephaestus/icons"
import { elysia } from "@/lib/elysia"
import { useTranslations } from "next-intl"
interface SessionItem {
  id: string
  deviceName: string
  clientType: string
  authMethod: string
  ipAddress: string | null
  lastIpAddress: string | null
  userAgent: string | null
  lastActiveAt: string
  createdAt: string
  isCurrent: boolean
}

type DeviceKind = "desktop" | "mobile" | "tv" | "extension" | "api" | "web"

function parseUserAgentSummary(ua: string): string | null {
  let browser = "Browser"
  if (ua.includes("Firefox/") && !ua.includes("Seamonkey/")) browser = "Firefox"
  else if (ua.includes("Edg/") || ua.includes("Edge/")) browser = "Edge"
  else if (ua.includes("OPR/") || ua.includes("Opera/")) browser = "Opera"
  else if (ua.includes("Vivaldi/")) browser = "Vivaldi"
  else if (ua.includes("Brave/")) browser = "Brave"
  else if (ua.includes("Chrome/") && !ua.includes("Chromium/")) browser = "Chrome"
  else if (ua.includes("Safari/") && !ua.includes("Chrome/") && !ua.includes("Chromium/")) browser = "Safari"
  else if (ua.includes("Tauri")) browser = "IRIS Desktop"
  else if (ua.includes("curl/")) browser = "curl"

  let os: string | null = null
  if (ua.includes("AppleTV")) os = "Apple TV"
  else if (ua.includes("Tizen")) os = "Samsung TV"
  else if (ua.includes("Web0S") || ua.includes("webOS")) os = "LG TV"
  else if (ua.includes("Roku")) os = "Roku"
  else if (ua.includes("Android TV") || ua.includes("BRAVIA") || ua.includes("SHIELD")) os = "Android TV"
  else if (ua.includes("Windows NT")) os = "Windows"
  else if (ua.includes("Android")) os = "Android"
  else if (ua.includes("iPad")) os = "iPadOS"
  else if (ua.includes("iPhone") || ua.includes("iPod")) os = "iOS"
  else if (ua.includes("CrOS")) os = "ChromeOS"
  else if (ua.includes("Mac OS X") || ua.includes("Macintosh")) os = "macOS"
  else if (ua.includes("Linux")) os = "Linux"

  if (!os && browser === "Browser") return null
  return os ? `${browser} on ${os}` : browser
}

function getDisplayDeviceName(item: SessionItem): string {
  const raw = item.deviceName?.trim()
  if (raw && raw !== "Device" && raw !== "Unknown Device") {
    return raw
  }
  if (item.userAgent) {
    const parsed = parseUserAgentSummary(item.userAgent)
    if (parsed) return parsed
  }
  return raw || "Unknown Device"
}

function getDeviceKind(item: SessionItem, displayName: string): { kind: DeviceKind; label: string } {
  if (item.clientType === "extension") return { kind: "extension", label: "Extension" }
  if (item.clientType === "api") return { kind: "api", label: "API" }

  const haystack = `${displayName} ${item.userAgent ?? ""}`.toLowerCase()
  if (haystack.includes("android tv") || haystack.includes("apple tv") || haystack.includes("samsung tv") || haystack.includes("lg tv") || haystack.includes("roku") || haystack.includes("tizen") || haystack.includes("webos") || haystack.includes("bravia")) {
    return { kind: "tv", label: "TV" }
  }
  if (haystack.includes("android") || haystack.includes("iphone") || haystack.includes("ipad") || haystack.includes("ipod") || haystack.includes("ios") || haystack.includes("mobile")) {
    return { kind: "mobile", label: "Mobile" }
  }
  if (item.clientType === "tauri" || haystack.includes("windows") || haystack.includes("macos") || haystack.includes("mac os") || haystack.includes("linux") || haystack.includes("chromeos")) {
    return { kind: "desktop", label: "Desktop" }
  }
  return { kind: "web", label: "Browser" }
}

function getClientIcon(kind: DeviceKind) {
  switch (kind) {
    case "desktop":
      return <IconDeviceDesktop className="size-4 text-primary-vibrant" />
    case "mobile":
      return <IconDeviceMobile className="size-4 text-primary-vibrant" />
    case "tv":
      return <IconDeviceTv className="size-4 text-primary-vibrant" />
    case "extension":
      return <IconPuzzle className="size-4 text-primary-vibrant" />
    case "api":
      return <IconTerminal2 className="size-4 text-primary-vibrant" />
    default:
      return <IconBrowser className="size-4 text-primary-vibrant" />
  }
}

function formatTimestamp(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  } catch {
    return iso
  }
}

export function SessionsCard(): React.JSX.Element {
  const tUi = useTranslations("navigation.settings.account.sessions")
  const t = useTranslations("navigation.settings.account.sessions")
  const [sessions, setSessions] = useState<SessionItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [revokingId, setRevokingId] = useState<string | null>(null)
  const [isRevokingOthers, setIsRevokingOthers] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState("")
  const [renamingId, setRenamingId] = useState<string | null>(null)

  const loadSessions = useCallback(async () => {
    setIsLoading(true)
    try {
      const res = await elysia.eleuthia.auth.sessions.get()
      if (res.data?.sessions) {
        setSessions(res.data.sessions as SessionItem[])
      }
    } catch {
      toast.error("Failed to load active sessions")
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadSessions()
  }, [loadSessions])

  const handleRevokeOne = async (sessionId: string) => {
    setRevokingId(sessionId)
    try {
      const res = await elysia.eleuthia.auth.sessions({ sessionId }).delete()
      if (res.error) {
        throw new Error((res.error.value as { detail?: string; message?: string } | undefined)?.detail || "Failed to revoke session")
      }
      setSessions((prev) => prev.filter((s) => s.id !== sessionId))
      toast.success("Session revoked")
    } catch (err: any) {
      toast.error(err.message || "Failed to revoke session")
    } finally {
      setRevokingId(null)
    }
  }

  const handleRevokeOthers = async () => {
    setIsRevokingOthers(true)
    try {
      const res = await elysia.eleuthia.auth.sessions.delete({
        query: { includeCurrent: false },
      })
      if (res.error) {
        throw new Error((res.error.value as { detail?: string; message?: string } | undefined)?.detail || "Failed to revoke other sessions")
      }
      setSessions((prev) => prev.filter((s) => s.isCurrent))
      toast.success("Signed out of all other devices")
    } catch (err: any) {
      toast.error(err.message || "Failed to revoke other sessions")
    } finally {
      setIsRevokingOthers(false)
    }
  }

  const handleStartRename = (item: SessionItem) => {
    setEditingId(item.id)
    setEditingName(getDisplayDeviceName(item))
  }

  const handleCancelRename = () => {
    setEditingId(null)
    setEditingName("")
  }

  const handleSaveRename = async (sessionId: string) => {
    const trimmed = editingName.trim()
    if (!trimmed) {
      toast.error("Session name cannot be empty")
      return
    }
    setRenamingId(sessionId)
    try {
      const { data, error } = await elysia.eleuthia.auth.sessions({ sessionId }).patch({ deviceName: trimmed })
      if (error || !data?.success) {
        throw new Error((error?.value as any)?.message || "Failed to rename session")
      }
      setSessions((prev) => prev.map((s) => (s.id === sessionId ? { ...s, deviceName: data.deviceName } : s)))
      setEditingId(null)
      setEditingName("")
      toast.success("Session renamed")
    } catch (err: any) {
      toast.error(err.message || "Failed to rename session")
    } finally {
      setRenamingId(null)
    }
  }

  const otherSessionsCount = sessions.filter((s) => !s.isCurrent).length

  return (
    <div className="space-y-4 rounded-2xl border border-border/60 bg-(--accent)/20 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary-vibrant/10 text-primary-vibrant">
            <IconDevices className="size-4.5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground">{t("title")}</h3>
            <p className="text-xs text-(--color-grey-vibrant)">{t("description")}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" iconOnly onClick={() => void loadSessions()} disabled={isLoading} aria-label={t("refresh")}>
            <IconRefresh className={`size-3.5 ${isLoading ? "animate-spin" : ""}`} />
          </Button>
          {otherSessionsCount > 0 && (
            <Button
              type="button"
              variant="outline"
              disabled={isRevokingOthers}
              onClick={() => void handleRevokeOthers()}
              className="text-negative-vibrant hover:border-destructive/40 hover:bg-negative-vibrant/10"
            >
              {isRevokingOthers ? <Spinner className="size-3.5" /> : <IconLogout className="size-3.5" />}
              <span>{t("signOutOthers")}</span>
            </Button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-6">
          <Spinner className="size-5 text-primary-vibrant" />
        </div>
      ) : sessions.length === 0 ? (
        <p className="py-4 text-center text-xs text-(--color-grey-vibrant)">{t("noSessions")}</p>
      ) : (
        <div className="space-y-2.5">
          {sessions.map((item) => {
            const displayIp = item.lastIpAddress || item.ipAddress
            const displayName = getDisplayDeviceName(item)
            const device = getDeviceKind(item, displayName)
            const isEditing = editingId === item.id
            return (
              <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/60 bg-background/60 p-3.5">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-(--accent)/40">{getClientIcon(device.kind)}</div>
                  <div className="min-w-0 flex-1 space-y-1">
                    {isEditing ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault()
                          void handleSaveRename(item.id)
                        }}
                        className="flex flex-wrap items-center gap-2"
                      >
                        <Input
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          maxLength={120}
                          autoFocus
                          disabled={renamingId === item.id}
                          placeholder={t("namePlaceholder")}
                          className="h-7 max-w-xs text-xs"
                        />
                        <Button type="submit" size="xs" disabled={renamingId === item.id} aria-label={t("saveName")}>
                          {renamingId === item.id ? <Spinner className="size-3" /> : <IconCheck className="size-3" />}
                          <span>{t("save")}</span>
                        </Button>
                        <Button type="button" size="xs" variant="ghost" disabled={renamingId === item.id} onClick={handleCancelRename} aria-label={t("cancelRename")}>
                          <IconX className="size-3" />
                        </Button>
                      </form>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-xs font-semibold text-foreground">{displayName}</span>
                        {item.isCurrent && (
                          <Badge variant="outline" className="border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                            {tUi("current")}
                          </Badge>
                        )}
                        <Badge variant="outline" className="text-(--color-grey-vibrant)">
                          {device.label}
                        </Badge>
                        <Badge variant="outline" className="text-(--color-grey-vibrant)">
                          {item.authMethod}
                        </Badge>
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-(--color-grey-vibrant)">
                      {displayIp && <span>IP: {displayIp}</span>}
                      <span>Last active: {formatTimestamp(item.lastActiveAt)}</span>
                      <span>Signed in: {formatTimestamp(item.createdAt)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {!isEditing && (
                    <Button type="button" variant="ghost" size="xs" onClick={() => handleStartRename(item)} aria-label={`Rename ${displayName}`}>
                      <IconPencil className="size-3.5" />
                      <span>{t("rename")}</span>
                    </Button>
                  )}
                  {!item.isCurrent && (
                    <Button type="button" variant="ghost" disabled={revokingId === item.id} onClick={() => void handleRevokeOne(item.id)} className="text-negative-vibrant hover:bg-negative-vibrant/10">
                      {revokingId === item.id ? <Spinner className="size-3.5" /> : <IconTrash className="size-3.5" />}
                      <span>{t("revoke")}</span>
                    </Button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
