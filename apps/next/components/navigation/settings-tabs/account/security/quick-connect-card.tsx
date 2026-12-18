"use client"

import React, { useState } from "react"
import { useTranslations } from "next-intl"
import { Button, Input, Spinner, toast } from "@NamelessLiberty/hephaestus"
import { IconDeviceTv, IconCheck, IconAlertTriangle, IconClipboard } from "@NamelessLiberty/hephaestus/icons"
import { elysia } from "@/lib/elysia"
export function QuickConnectCard(): React.JSX.Element {
  const t = useTranslations("navigation.settings.account.security")
  const [code, setCode] = useState("")
  const [isApproving, setIsApproving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // Format code as XXXX-XXXX or uppercase alphanumeric
  const handleCodeChange = (raw: string) => {
    setError(null)
    setSuccess(null)
    const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, "")
    if (clean.length <= 4) {
      setCode(clean)
    } else {
      setCode(`${clean.slice(0, 4)}-${clean.slice(4, 8)}`)
    }
  }

  // Paste from clipboard
  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText()
      if (text) {
        handleCodeChange(text.trim())
      }
    } catch {
      toast.error(t("failedReadClipboard"))
    }
  }

  // Submit Quick Connect Code approval
  const handleApprove = async (e: React.FormEvent) => {
    e.preventDefault()
    const cleanCode = code.trim()
    if (!cleanCode) return

    setIsApproving(true)
    setError(null)
    setSuccess(null)

    try {
      const res = await elysia.eleuthia.auth.qc.approve.post({
        code: cleanCode,
      })

      if (res.error) {
        const errorData = res.error?.value as { message?: string } | undefined
        const msg = errorData?.message || t("invalidOrExpiredCode")
        throw new Error(msg)
      }

      setSuccess(t("deviceLinkedSuccess"))
      toast.success(t("deviceApprovedSuccess"))
      setCode("")
    } catch (err: any) {
      console.error("[QuickConnect] Approval error:", err)
      const msg = err.message || t("failedApproveCode")
      setError(msg)
      toast.error(msg)
    } finally {
      setIsApproving(false)
    }
  }

  return (
    <form onSubmit={handleApprove} className="space-y-3.5 rounded-2xl border border-border/60 bg-(--accent)/20 p-4 shadow-2xs sm:space-y-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary-vibrant/10 text-primary-vibrant">
            <IconDeviceTv className="size-4" />
          </div>
          <div className="min-w-0">
            <h4 className="text-sm font-semibold text-foreground">{t("quickConnect")}</h4>
          </div>
        </div>
      </div>

      {error && (
        <div className="flex animate-in items-center gap-2 rounded-xl border border-destructive/30 bg-negative-vibrant/10 p-3 text-xs text-negative-vibrant fade-in-50">
          <IconAlertTriangle className="size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex animate-in items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-400 fade-in-50">
          <IconCheck className="size-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <div className="space-y-3 pt-1">
        <div className="space-y-1">
          <label className="text-xs font-medium text-foreground/80">{t("pairingCodeLabel")}</label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Input type="text" value={code} onChange={(e) => handleCodeChange(e.target.value)} placeholder="XXXX-XXXX" maxLength={9} className="pe-10 font-mono tracking-widest uppercase" />
              <button type="button" tabIndex={-1} onClick={handlePaste} className="absolute end-2.5 top-1/2 -translate-y-1/2 cursor-pointer p-1 text-(--color-grey-vibrant) transition-colors hover:text-foreground" title={t("pasteClipboardTitle")}>
                <IconClipboard className="size-4" />
              </button>
            </div>

            <Button type="submit" disabled={isApproving || code.replace(/[^A-Z0-9]/g, "").length < 6} className="shrink-0">
              {isApproving ? <Spinner className="size-3.5" /> : <IconCheck className="size-3.5" />}
              <span>{t("approveDevice")}</span>
            </Button>
          </div>
        </div>
      </div>
    </form>
  )
}
