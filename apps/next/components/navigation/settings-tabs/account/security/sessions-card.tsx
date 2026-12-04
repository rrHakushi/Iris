"use client"

import React, { useState, useEffect, useCallback } from "react"
import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import { Spinner } from "@workspace/ui/components/spinner"
import { IconDevices, IconDeviceDesktop, IconBrowser, IconPuzzle, IconTerminal2, IconTrash, IconRefresh, IconLogout } from "@tabler/icons-react"
import { elysia } from "@/lib/elysia"
import { toast } from "sonner"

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

function getClientIcon(clientType: string) {
  switch (clientType) {
    case "tauri":
      return <IconDeviceDesktop className="size-4 text-primary" />
    case "extension":
      return <IconPuzzle className="size-4 text-primary" />
    case "api":
      return <IconTerminal2 className="size-4 text-primary" />
    default:
      return <IconBrowser className="size-4 text-primary" />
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
  const [sessions, setSessions] = useState<SessionItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [revokingId, setRevokingId] = useState<string | null>(null)
  const [isRevokingOthers, setIsRevokingOthers] = useState(false)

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

  const otherSessionsCount = sessions.filter((s) => !s.isCurrent).length

  return (
    <div className="space-y-4 rounded-2xl border border-border/60 bg-muted/20 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
            <IconDevices className="size-4.5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground">Active Sessions</h3>
            <p className="text-xs text-muted-foreground">Devices and clients currently signed in to your account.</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="icon-sm" onPress={() => void loadSessions()} isDisabled={isLoading} aria-label="Refresh active sessions" className="size-8 rounded-xl">
            <IconRefresh className={`size-3.5 ${isLoading ? "animate-spin" : ""}`} />
          </Button>
          {otherSessionsCount > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              isDisabled={isRevokingOthers}
              onPress={() => void handleRevokeOthers()}
              className="h-8 gap-1.5 rounded-xl px-3 text-xs text-destructive hover:border-destructive/40 hover:bg-destructive/10"
            >
              {isRevokingOthers ? <Spinner className="size-3.5" /> : <IconLogout className="size-3.5" />}
              <span>Sign out other devices</span>
            </Button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-6">
          <Spinner className="size-5 text-primary" />
        </div>
      ) : sessions.length === 0 ? (
        <p className="py-4 text-center text-xs text-muted-foreground">No active sessions found.</p>
      ) : (
        <div className="space-y-2.5">
          {sessions.map((item) => {
            const displayIp = item.lastIpAddress || item.ipAddress
            return (
              <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/60 bg-background/60 p-3.5">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/40">{getClientIcon(item.clientType)}</div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-xs font-semibold text-foreground">{item.deviceName}</span>
                      {item.isCurrent && (
                        <Badge variant="outline" className="h-4.5 border-emerald-500/30 bg-emerald-500/10 px-2 text-[10px] font-semibold text-emerald-400">
                          Current
                        </Badge>
                      )}
                      <Badge variant="outline" className="h-4.5 border-border/70 px-2 text-[10px] font-normal text-muted-foreground">
                        {item.authMethod}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                      {displayIp && <span>IP: {displayIp}</span>}
                      <span>Last active: {formatTimestamp(item.lastActiveAt)}</span>
                      <span>Signed in: {formatTimestamp(item.createdAt)}</span>
                    </div>
                  </div>
                </div>

                {!item.isCurrent && (
                  <Button type="button" variant="ghost" size="sm" isDisabled={revokingId === item.id} onPress={() => void handleRevokeOne(item.id)} className="h-8 gap-1.5 rounded-lg px-2.5 text-xs text-destructive hover:bg-destructive/10">
                    {revokingId === item.id ? <Spinner className="size-3.5" /> : <IconTrash className="size-3.5" />}
                    <span>Revoke</span>
                  </Button>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
