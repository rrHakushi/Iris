"use client"

import React, { useState, useEffect, useCallback } from "react"
import { Button, Badge, Spinner, toast } from "@NamelessLiberty/hephaestus"
import { IconLink, IconUnlink, IconShieldCheck } from "@NamelessLiberty/hephaestus/icons"
import { elysia } from "@/lib/elysia"
import { useTranslations } from "next-intl"
interface OAuthAccountItem {
  provider: string
  name: string
  icon?: string
  linked: boolean
  providerAccountId: string | null
  email: string | null
  displayName: string | null
  avatarUrl: string | null
  linkedAt: string | null
}

export function OAuthAccountsCard(): React.JSX.Element | null {
  const t = useTranslations("navigation.settings.account.oauthAccounts")
  const [accounts, setAccounts] = useState<OAuthAccountItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [unlinkingProvider, setUnlinkingProvider] = useState<string | null>(null)

  const loadAccounts = useCallback(async () => {
    setIsLoading(true)
    try {
      const res = await elysia.eleuthia.auth.oauth.accounts.get()
      if (res.data?.accounts) {
        setAccounts(res.data.accounts as OAuthAccountItem[])
      }
    } catch {
      /* fail silently if not configured */
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadAccounts()
  }, [loadAccounts])

  const handleLink = (providerId: string) => {
    window.location.href = `${window.location.origin}/elysia/eleuthia/auth/oauth/${encodeURIComponent(providerId)}/start?mode=link`
  }

  const handleUnlink = async (providerId: string, name: string) => {
    setUnlinkingProvider(providerId)
    try {
      const res = await elysia.eleuthia.auth.oauth.accounts({ provider: providerId }).delete()
      if (res.error) {
        throw new Error((res.error.value as { detail?: string; message?: string } | undefined)?.detail || `Failed to unlink ${name}`)
      }
      setAccounts((prev) => prev.map((a) => (a.provider === providerId ? { ...a, linked: false, providerAccountId: null, email: null, displayName: null, avatarUrl: null, linkedAt: null } : a)))
      toast.success(`Unlinked ${name}`)
    } catch (err: any) {
      toast.error(err.message || `Failed to unlink ${name}`)
    } finally {
      setUnlinkingProvider(null)
    }
  }

  if (!isLoading && accounts.length === 0) {
    return null
  }

  return (
    <div className="space-y-4 rounded-2xl p-5 border border-border/60 bg-(--accent)/20">
      <div className="gap-3 flex items-center">
        <div className="size-9 rounded-xl border-primary/20 flex shrink-0 items-center justify-center border bg-primary-vibrant/10 text-primary-vibrant">
          <IconShieldCheck className="size-4.5" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-foreground">{t("title")}</h3>
          <p className="text-xs text-(--color-grey-vibrant)">{t("description")}</p>
        </div>
      </div>

      {isLoading ? (
        <div className="py-5 flex items-center justify-center">
          <Spinner className="size-5 text-primary-vibrant" />
        </div>
      ) : (
        <div className="space-y-2.5">
          {accounts.map((item) => (
            <div key={item.provider} className="gap-3 rounded-xl p-3.5 flex flex-wrap items-center justify-between border border-border/60 bg-background/60">
              <div className="min-w-0 space-y-0.5">
                <div className="gap-2 flex items-center">
                  <span className="text-xs font-semibold text-foreground">{item.name}</span>
                  {item.linked ? (
                    <Badge variant="outline" className="border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                      {t("linked")}
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-(--color-grey-vibrant)">
                      {t("notLinked")}
                    </Badge>
                  )}
                </div>
                {item.linked && (item.displayName || item.email) && (
                  <p className="truncate text-[11px] text-(--color-grey-vibrant)">
                    {item.displayName}
                    {item.displayName && item.email ? " • " : ""}
                    {item.email}
                  </p>
                )}
              </div>

              {item.linked ? (
                <Button
                  type="button"
                  variant="outline"
                  disabled={unlinkingProvider === item.provider}
                  onClick={() => void handleUnlink(item.provider, item.name)}
                  className="hover:border-destructive/40 text-negative-vibrant hover:bg-negative-vibrant/10"
                >
                  {unlinkingProvider === item.provider ? <Spinner className="size-3.5" /> : <IconUnlink className="size-3.5" />}
                  <span>{t("unlink")}</span>
                </Button>
              ) : (
                <Button type="button" variant="outline" onClick={() => handleLink(item.provider)}>
                  <IconLink className="size-3.5" />
                  <span>{t("link")}</span>
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
