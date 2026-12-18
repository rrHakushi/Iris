"use client"

import React, { useEffect, useState } from "react"
import { IconAlertTriangle, IconMaximize, IconServer, IconZoomIn } from "@NamelessLiberty/hephaestus/icons"
import { Button, Dialog, DialogContent, DialogDescription, DialogTitle, toast } from "@NamelessLiberty/hephaestus"
import { signOut } from "@NamelessLiberty/eleuthia/context/session-context"
import { useTranslations } from "next-intl"
interface AppSettingsPayload {
  serverUrl: string | null
  zoom: number
}

function getTauriInvoke() {
  if (typeof window === "undefined") return null
  return (
    (
      window as unknown as {
        __TAURI__?: {
          core?: {
            invoke?: <T = unknown>(cmd: string, args?: Record<string, unknown>) => Promise<T>
          }
        }
      }
    ).__TAURI__?.core?.invoke ?? null
  )
}

const ZOOM_PRESETS = [0.75, 0.9, 1.0, 1.1, 1.25, 1.5]

export function AppSettingsTab(): React.JSX.Element {
  const tUi = useTranslations("navigation.settings.tauri")
  const t = useTranslations("navigation.settings.tauri")
  const [serverUrl, setServerUrl] = useState<string | null>(null)
  const [zoom, setZoom] = useState<number>(1.0)
  const [loading, setLoading] = useState(true)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [switching, setSwitching] = useState(false)
  const [isMobilePlatform, setIsMobilePlatform] = useState(false)

  useEffect(() => {
    setIsMobilePlatform(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent))
    const invoke = getTauriInvoke()
    if (!invoke) {
      setLoading(false)
      return
    }
    invoke<AppSettingsPayload>("get_app_settings")
      .then((res) => {
        setServerUrl(res.serverUrl ?? null)
        setZoom(typeof res.zoom === "number" ? res.zoom : 1.0)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const handleZoomChange = async (nextZoom: number) => {
    const clamped = Math.min(2.0, Math.max(0.5, Number(nextZoom.toFixed(2))))
    setZoom(clamped)
    const invoke = getTauriInvoke()
    if (!invoke) return
    try {
      const applied = await invoke<number>("set_zoom", { zoom: clamped })
      setZoom(applied)
    } catch (err: any) {
      toast.error(err?.message || "Failed to update zoom")
    }
  }

  const handleResetWindow = async () => {
    const invoke = getTauriInvoke()
    if (!invoke) return
    try {
      await invoke("reset_window_state")
      toast.success("Window size and position reset")
    } catch (err: any) {
      toast.error(err?.message || "Failed to reset window state")
    }
  }

  const handleConfirmChangeServer = async () => {
    const invoke = getTauriInvoke()
    if (!invoke) return
    setSwitching(true)
    try {
      await signOut({ redirect: false }).catch(() => {})
      try {
        window.localStorage.clear()
        window.sessionStorage.clear()
      } catch {
        // ignore storage errors
      }
      await invoke("reset_and_disconnect")
    } catch (err: any) {
      toast.error(err?.message || "Failed to switch server")
      setSwitching(false)
      setConfirmOpen(false)
    }
  }

  return (
    <div className="gap-6 flex flex-col">
      <div>
        <h3 className="text-base font-semibold text-foreground">{t("title")}</h3>
        <p className="text-xs text-(--color-grey-vibrant)">{t("description")}</p>
      </div>

      {/* Server Connection */}
      <div className="gap-3 rounded-xl p-4 flex flex-col border border-border bg-(--surface)/50">
        <div className="gap-2 flex items-center">
          <IconServer className="size-4 text-primary-vibrant" />
          <span className="text-sm font-medium text-foreground">{t("serverConnection")}</span>
        </div>
        <div className="gap-2 sm:flex-row sm:items-center sm:justify-between flex flex-col">
          <div className="min-w-0">
            <p className="text-xs text-(--color-grey-vibrant)">{t("connectedServer")}</p>
            <p className="text-xs truncate font-mono text-foreground">{loading ? "Loading..." : serverUrl || (typeof window !== "undefined" ? window.location.origin : "Not configured")}</p>
          </div>
          <Button type="button" variant="destructive" onClick={() => setConfirmOpen(true)} className="shrink-0">
            {tUi("changeServer")}
          </Button>
        </div>
      </div>

      {/* UI Zoom */}
      <div className="gap-3 rounded-xl p-4 flex flex-col border border-border bg-(--surface)/50">
        <div className="gap-2 flex items-center justify-between">
          <div className="gap-2 flex items-center">
            <IconZoomIn className="size-4 text-primary-vibrant" />
            <span className="text-sm font-medium text-foreground">{t("uiZoom")}</span>
          </div>
          <span className="text-xs font-semibold font-mono text-primary-vibrant">{Math.round(zoom * 100)}%</span>
        </div>

        <input
          type="range"
          min={50}
          max={200}
          step={5}
          value={Math.round(zoom * 100)}
          onChange={(e) => void handleZoomChange(Number(e.target.value) / 100)}
          className="accent-primary w-full cursor-pointer"
          aria-label={t("uiZoomPercentage")}
        />

        <div className="gap-1.5 flex flex-wrap">
          {ZOOM_PRESETS.map((preset) => {
            const active = Math.abs(zoom - preset) < 0.01
            return (
              <Button key={preset} type="button" size="xs" variant={active ? "primary" : "outline"} onClick={() => void handleZoomChange(preset)} className="font-mono">
                {Math.round(preset * 100)}%
              </Button>
            )
          })}
        </div>
      </div>

      {/* Desktop Window */}
      {!isMobilePlatform && (
        <div className="gap-4 rounded-xl p-4 flex items-center justify-between border border-border bg-(--surface)/50">
          <div className="gap-2.5 flex items-center">
            <IconMaximize className="size-4 shrink-0 text-primary-vibrant" />
            <div>
              <p className="text-sm font-medium text-foreground">{t("windowLayout")}</p>
              <p className="text-xs text-(--color-grey-vibrant)">Reset saved window size and screen position to default (1280×800).</p>
            </div>
          </div>
          <Button type="button" variant="outline" onClick={() => void handleResetWindow()} className="shrink-0">
            {tUi("resetWindow")}
          </Button>
        </div>
      )}

      {/* Change Server Warning Dialog */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="max-w-md">
          <div className="gap-4 p-1 flex flex-col">
            <div className="gap-3 flex items-start">
              <div className="size-10 flex shrink-0 items-center justify-center rounded-full bg-negative-vibrant/15 text-negative-vibrant">
                <IconAlertTriangle className="size-5" />
              </div>
              <div className="gap-1 flex flex-col">
                <DialogTitle className="text-base font-semibold">Change Server &amp; Log Out?</DialogTitle>
                <DialogDescription className="text-xs text-(--color-grey-vibrant)">{tUi("switchServerWarning")}</DialogDescription>
              </div>
            </div>

            <div className="gap-2 flex justify-end">
              <Button type="button" variant="outline" disabled={switching} onClick={() => setConfirmOpen(false)}>
                {tUi("cancel")}
              </Button>
              <Button type="button" variant="destructive" disabled={switching} onClick={() => void handleConfirmChangeServer()}>
                {switching ? tUi("disconnecting") : tUi("logoutChangeServer")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
