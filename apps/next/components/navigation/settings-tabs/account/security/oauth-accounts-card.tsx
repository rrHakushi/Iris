"use client"

import React, { useState, useEffect, useCallback } from "react"
import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import { Spinner } from "@workspace/ui/components/spinner"
import { IconLink, IconUnlink, IconShieldCheck } from "@tabler/icons-react"
import { elysia } from "@/lib/elysia"
import { toast } from "sonner"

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
    <div className="space-y-4 rounded-2xl border border-border/60 bg-muted/20 p-5">
      <div className="flex items-center gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
          <IconShieldCheck className="size-4.5" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-foreground">External OAuth Login</h3>
          <p className="text-xs text-muted-foreground">Link external identity providers to sign in to your account.</p>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-5">
          <Spinner className="size-5 text-primary" />
        </div>
      ) : (
        <div className="space-y-2.5">
          {accounts.map((item) => (
            <div key={item.provider} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/60 bg-background/60 p-3.5">
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-foreground">{item.name}</span>
                  {item.linked ? (
                    <Badge variant="outline" className="h-4.5 border-emerald-500/30 bg-emerald-500/10 px-2 text-[10px] font-semibold text-emerald-400">
                      Linked
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="h-4.5 border-border/70 px-2 text-[10px] font-normal text-muted-foreground">
                      Not linked
                    </Badge>
                  )}
                </div>
                {item.linked && (item.displayName || item.email) && (
                  <p className="truncate text-[11px] text-muted-foreground">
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
                  size="sm"
                  isDisabled={unlinkingProvider === item.provider}
                  onPress={() => void handleUnlink(item.provider, item.name)}
                  className="h-8 gap-1.5 rounded-xl px-3 text-xs text-destructive hover:border-destructive/40 hover:bg-destructive/10"
                >
                  {unlinkingProvider === item.provider ? <Spinner className="size-3.5" /> : <IconUnlink className="size-3.5" />}
                  <span>Unlink</span>
                </Button>
              ) : (
                <Button type="button" variant="outline" size="sm" onPress={() => handleLink(item.provider)} className="h-8 gap-1.5 rounded-xl px-3 text-xs">
                  <IconLink className="size-3.5" />
                  <span>Link</span>
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
