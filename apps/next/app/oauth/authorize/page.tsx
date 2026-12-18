"use client"

import React, { useEffect, useState, useCallback, Suspense } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { useSession } from "@NamelessLiberty/eleuthia/context/session-context"
import { Button } from "@NamelessLiberty/hephaestus"
import { Spinner } from "@NamelessLiberty/hephaestus"
import { Badge } from "@NamelessLiberty/hephaestus"
import { IconShieldCheck, IconAlertCircle, IconExternalLink, IconCheck, IconX } from "@NamelessLiberty/hephaestus/icons"
import { elysia } from "@/lib/elysia"
import { toast } from "@NamelessLiberty/hephaestus"
interface ClientData {
  clientId: string
  name: string
  description?: string | null
  logoUrl?: string | null
  websiteUrl?: string | null
  isTrusted?: boolean
}

function OAuthAuthorizeContent(): React.JSX.Element {
  const t = useTranslations("apps.oauth.authorize")
  const searchParams = useSearchParams()
  const router = useRouter()
  const { data: authSession, status: authStatus } = useSession()

  const clientId = searchParams.get("client_id") || ""
  const redirectUri = searchParams.get("redirect_uri") || ""
  const scope = searchParams.get("scope") || "openid profile email"
  const state = searchParams.get("state") || ""
  const nonce = searchParams.get("nonce") || ""
  const codeChallenge = searchParams.get("code_challenge") || ""
  const codeChallengeMethod = searchParams.get("code_challenge_method") || ""

  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [clientData, setClientData] = useState<ClientData | null>(null)

  // Redirect to login if user is unauthenticated
  useEffect(() => {
    if (authStatus === "unauthenticated") {
      const fullUrl = window.location.href
      router.push(`/eleuthia/auth/login?callbackUrl=${encodeURIComponent(fullUrl)}`)
    }
  }, [authStatus, router])

  // Load client details and validation
  const loadAuthorizationInfo = useCallback(async () => {
    if (!clientId || !redirectUri) {
      setErrorMessage(t("missingParams"))
      setIsLoading(false)
      return
    }

    try {
      const res = await elysia.eleuthia.oauth.authorize.get({
        query: {
          client_id: clientId,
          redirect_uri: redirectUri,
          scope,
          state: state || undefined,
          nonce: nonce || undefined,
          code_challenge: codeChallenge || undefined,
          code_challenge_method: codeChallengeMethod || undefined,
        },
      })

      if (res.error) {
        const errData = res.error.value as { error_description?: string; message?: string } | undefined
        setErrorMessage(errData?.error_description || errData?.message || t("invalidRequest"))
        setIsLoading(false)
        return
      }

      const data = res.data
      if (data?.success && data.client) {
        setClientData(data.client)
      }
    } catch (err: any) {
      setErrorMessage(err.message || t("failedValidate"))
    } finally {
      setIsLoading(false)
    }
  }, [clientId, redirectUri, scope, state, nonce, codeChallenge, codeChallengeMethod, t])

  useEffect(() => {
    if (authStatus === "authenticated") {
      loadAuthorizationInfo()
    }
  }, [authStatus, loadAuthorizationInfo])

  // Handle user approval
  const handleAuthorize = async () => {
    setIsSubmitting(true)
    try {
      const res = await elysia.eleuthia.oauth.authorize.post(
        {
          client_id: clientId,
          redirect_uri: redirectUri,
          scope,
          state: state || undefined,
          nonce: nonce || undefined,
          code_challenge: codeChallenge || undefined,
          code_challenge_method: codeChallengeMethod || undefined,
        },
        {
          fetch: { credentials: "include" },
        }
      )

      if (res.error) {
        const errData = res.error.value as { error_description?: string; message?: string } | undefined
        const msg = errData?.error_description || errData?.message || t("failedAuthorize")
        toast.error(msg)
        setIsSubmitting(false)
        return
      }

      const postData = res.data as { redirectUrl?: string } | null
      if (postData?.redirectUrl) {
        window.location.href = postData.redirectUrl
      }
    } catch (err: any) {
      toast.error(err.message || t("failedComplete"))
      setIsSubmitting(false)
    }
  }

  // Handle user rejection
  const handleCancel = () => {
    try {
      const target = new URL(redirectUri)
      target.searchParams.set("error", "access_denied")
      target.searchParams.set("error_description", "User denied authorization.")
      if (state) {
        target.searchParams.set("state", state)
      }
      window.location.href = target.toString()
    } catch {
      router.push("/")
    }
  }

  if (authStatus === "loading" || (isLoading && !errorMessage)) {
    return (
      <div className="p-4 flex min-h-svh flex-col items-center justify-center">
        <Spinner className="size-8 text-primary-vibrant" />
        <p className="mt-4 text-sm text-grey-vibrant">{t("validating")}</p>
      </div>
    )
  }

  if (errorMessage) {
    return (
      <div className="p-4 flex min-h-svh flex-col items-center justify-center">
        <div className="max-w-md rounded-2xl border-destructive/30 p-6 w-full border bg-surface text-center shadow-lg">
          <div className="mb-4 size-12 mx-auto flex items-center justify-center rounded-full bg-negative-vibrant/10 text-negative-vibrant">
            <IconAlertCircle className="size-6" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight font-heading text-foreground">{t("errorTitle")}</h1>
          <p className="mt-2 text-sm leading-relaxed text-grey-vibrant">{errorMessage}</p>
          <div className="mt-6 flex justify-center">
            <Button variant="outline" onClick={() => router.push("/")}>
              {t("returnToIris")}
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="px-4 py-8 flex min-h-svh flex-col items-center justify-center bg-background">
      <div className="max-w-md rounded-2xl shadow-xl w-full overflow-hidden border border-border bg-surface transition-all">
        {/* Header Branding */}
        <div className="px-6 py-5 border-b border-border bg-accent/40 text-center">
          <div className="mb-3 size-14 rounded-2xl mx-auto flex items-center justify-center overflow-hidden border border-border bg-surface shadow-sm">
            {clientData?.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={clientData.logoUrl} alt={clientData.name} className="size-full object-cover" />
            ) : (
              <IconShieldCheck className="size-7 text-primary-vibrant" />
            )}
          </div>
          <h1 className="text-xl font-semibold tracking-tight font-heading text-foreground">{clientData?.name}</h1>
          <div className="mt-1 gap-1.5 text-xs flex items-center justify-center text-grey-vibrant">
            {clientData?.websiteUrl ? (
              <a href={clientData.websiteUrl} target="_blank" rel="noopener noreferrer" className="gap-1 inline-flex items-center transition-colors hover:text-foreground">
                <span>{new URL(clientData.websiteUrl).hostname}</span>
                <IconExternalLink className="size-3" />
              </a>
            ) : (
              <span>{t("wantsToConnect")}</span>
            )}
            {clientData?.isTrusted && (
              <Badge variant="secondary" className="h-4 px-1.5 py-0 text-[10px]">
                {t("verified")}
              </Badge>
            )}
          </div>
        </div>

        {/* User Account Info */}
        <div className="px-6 py-3 text-xs flex items-center justify-between border-b border-border/70 bg-accent/20">
          <span className="text-grey-vibrant">{t("authorizingAs")}</span>
          <span className="font-medium text-foreground">@{authSession?.user?.username || "user"}</span>
        </div>

        {/* Full Account Access Notice */}
        <div className="px-6 py-5">
          <div className="gap-3 rounded-xl p-3.5 flex items-start border border-border/60 bg-accent/10">
            <IconShieldCheck className="mt-0.5 size-4.5 shrink-0 text-primary-vibrant" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground">{t("fullAccessTitle")}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-grey-vibrant">{t("fullAccessDesc")}</p>
            </div>
          </div>

          <div className="mt-4 rounded-xl p-3 leading-relaxed border border-border/40 bg-accent/20 text-[11px] text-grey-vibrant">
            {t.rich("consentNotice", {
              strong: (chunks) => <strong className="text-foreground">{chunks}</strong>,
            })}
          </div>
        </div>

        {/* Actions Footer */}
        <div className="gap-3 px-6 py-4 flex items-center justify-end border-t border-border bg-accent/30">
          <Button type="button" variant="outline" disabled={isSubmitting} onClick={handleCancel} className="h-9 px-4">
            <IconX className="me-1.5 size-4" />
            {t("cancel")}
          </Button>
          <Button type="button" disabled={isSubmitting} onClick={handleAuthorize} className="h-9 px-5 text-primary-vibrant-foreground bg-primary-vibrant hover:bg-primary-vibrant/90">
            {isSubmitting ? (
              <>
                <Spinner className="me-2 size-4" />
                {t("authorizing")}
              </>
            ) : (
              <>
                <IconCheck className="me-1.5 size-4" />
                {t("authorize")}
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}

export default function OAuthAuthorizePage(): React.JSX.Element {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-svh items-center justify-center">
          <Spinner className="size-8 text-primary-vibrant" />
        </div>
      }
    >
      <OAuthAuthorizeContent />
    </Suspense>
  )
}
