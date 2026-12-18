"use client"

import React, { useState, useEffect } from "react"
import { useTranslations } from "next-intl"
import { elysia } from "@/lib/elysia"
import { Button, Switch, toast } from "@NamelessLiberty/hephaestus"
import { IconHistory, IconTrash, IconBrowser, IconCopy, IconCheck, IconInfoCircle } from "@NamelessLiberty/hephaestus/icons"
import type { SettingsTabProps } from "../types"

export function SearchSettingsTab({}: SettingsTabProps): React.JSX.Element {
  const t = useTranslations("kiroshi.settings")
  const [historyEnabled, setHistoryEnabled] = useState(true)
  const [isLoading, setIsLoading] = useState(true)
  const [isUpdating, setIsUpdating] = useState(false)
  const [isClearing, setIsClearing] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const [copiedUrl, setCopiedUrl] = useState(false)

  const origin = typeof window !== "undefined" ? window.location.origin : "https://your-iris-instance.com"
  const searchEngineUrl = `${origin}/kiroshi?q=%s`

  useEffect(() => {
    let isMounted = true
    async function loadSettings() {
      try {
        const res = await elysia.kiroshi.settings.get()
        if (res.data?.success && isMounted) {
          setHistoryEnabled(res.data.settings.historyEnabled)
        }
      } catch (err) {
        console.error("Failed to load search settings:", err)
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }
    loadSettings()
    return () => {
      isMounted = false
    }
  }, [])

  const handleToggleHistory = async (checked: boolean) => {
    setIsUpdating(true)
    setHistoryEnabled(checked)
    try {
      const res = await elysia.kiroshi.settings.patch({
        historyEnabled: checked,
      })
      if (res.data?.success) {
        toast.success(checked ? t("historyEnabledToast") : t("historyPausedToast"))
      } else {
        setHistoryEnabled(!checked)
        toast.error(t("historyUpdateErrorToast"))
      }
    } catch {
      setHistoryEnabled(!checked)
      toast.error(t("historyUpdateErrorToast"))
    } finally {
      setIsUpdating(false)
    }
  }

  const handleClearHistory = async () => {
    if (!confirmClear) {
      setConfirmClear(true)
      return
    }

    setIsClearing(true)
    try {
      const res = await elysia.kiroshi.history.delete()
      if (res.data?.success) {
        toast.success(t("historyClearedToast"))
        setConfirmClear(false)
      } else {
        toast.error(t("historyClearErrorToast"))
      }
    } catch {
      toast.error(t("historyClearErrorToast"))
    } finally {
      setIsClearing(false)
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    setCopiedUrl(true)
    toast.success(t("copiedToast"))
    setTimeout(() => setCopiedUrl(false), 2000)
  }

  return (
    <div className="space-y-6 text-(--foreground)">
      {/* Search History Section */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-base font-semibold">
          <IconHistory className="size-5 text-(--color-primary-vibrant)" />
          <span>{t("searchHistory")}</span>
        </div>

        <div className="space-y-4 rounded-xl border border-(--border)/50 bg-(--surface) p-4">
          <div className="flex items-center justify-between gap-4">
            <span className="text-sm font-medium">{t("recordHistory")}</span>
            <Switch checked={historyEnabled} disabled={isLoading || isUpdating} onCheckedChange={handleToggleHistory} />
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-(--border)/40 pt-2">
            <span className="text-sm font-medium text-destructive">{t("clearHistory")}</span>
            <div className="flex items-center gap-2">
              {confirmClear && (
                <Button size="s" variant="ghost" onClick={() => setConfirmClear(false)} disabled={isClearing}>
                  {t("cancel")}
                </Button>
              )}
              <Button size="s" variant={confirmClear ? "destructive" : "outline"} disabled={isClearing} onClick={handleClearHistory} className="gap-1.5">
                <IconTrash className="size-4" />
                {confirmClear ? t("confirmClear") : t("clearAllHistory")}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Browser Integration Section */}
      <div className="space-y-4 border-t border-(--border)/50 pt-4">
        <div className="flex items-center gap-2 text-base font-semibold">
          <IconBrowser className="size-5 text-(--color-primary-vibrant)" />
          <span>{t("browserSearchEngine")}</span>
        </div>

        <div className="space-y-3 rounded-xl border border-(--border)/50 bg-(--surface) p-4">
          <div className="space-y-1.5">
            <span className="text-xs font-medium tracking-wider text-(--color-grey-vibrant) uppercase">{t("searchUrlTemplate")}</span>
            <div className="flex items-center gap-2">
              <div className="flex-1 truncate rounded-lg border border-(--border)/30 bg-(--accent)/60 p-2.5 font-mono text-xs select-all">{searchEngineUrl}</div>
              <Button size="s" variant="outline" onClick={() => copyToClipboard(searchEngineUrl)} className="shrink-0 gap-1.5">
                {copiedUrl ? <IconCheck className="size-4 text-emerald-500" /> : <IconCopy className="size-4" />}
                {copiedUrl ? t("copied") : t("copy")}
              </Button>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-lg bg-(--accent)/40 p-3 text-xs text-(--color-grey-vibrant)">
            <IconInfoCircle className="mt-0.5 size-4 shrink-0 text-(--color-primary-vibrant)" />
            <div>
              <span>
                <strong>{t("authNoteLabel")}</strong> {t("authNoteBefore")}
                <code className="rounded bg-(--accent) px-1 py-0.5 text-(--foreground)">x-api-key</code>
                {t("authNoteOr")}
                <code className="rounded bg-(--accent) px-1 py-0.5 text-(--foreground)">Authorization: Bearer &lt;key&gt;</code>
                {t("authNoteAfter")}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default SearchSettingsTab
