"use client"

import React, { useEffect, useState, useCallback, Suspense } from "react"
import { useSearchParams, useRouter } from "next/navigation"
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
      setErrorMessage("Missing required client_id or redirect_uri parameters.")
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
        setErrorMessage(errData?.error_description || errData?.message || "Invalid authorization request.")
        setIsLoading(false)
        return
      }

      const data = res.data
      if (data?.success && data.client) {
        setClientData(data.client)
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to validate authorization request.")
    } finally {
      setIsLoading(false)
    }
  }, [clientId, redirectUri, scope, state, nonce, codeChallenge, codeChallengeMethod])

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
        const msg = errData?.error_description || errData?.message || "Failed to authorize application."
        toast.error(msg)
        setIsSubmitting(false)
        return
      }

      const postData = res.data as { redirectUrl?: string } | null
      if (postData?.redirectUrl) {
        window.location.href = postData.redirectUrl
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to complete authorization.")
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
      <div className="flex min-h-svh flex-col items-center justify-center p-4">
        <Spinner className="size-8 text-primary-vibrant" />
        <p className="mt-4 text-sm text-grey-vibrant">Validating authorization request...</p>
      </div>
    )
  }

  if (errorMessage) {
    return (
      <div className="flex min-h-svh flex-col items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl border border-destructive/30 bg-surface p-6 text-center shadow-lg">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-negative-vibrant/10 text-negative-vibrant">
            <IconAlertCircle className="size-6" />
          </div>
          <h1 className="font-heading text-xl font-semibold tracking-tight text-foreground">Authorization Error</h1>
          <p className="mt-2 text-sm leading-relaxed text-grey-vibrant">{errorMessage}</p>
          <div className="mt-6 flex justify-center">
            <Button variant="outline" onClick={() => router.push("/")}>
              Return to IRIS
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-background px-4 py-8">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-border bg-surface shadow-xl transition-all">
        {/* Header Branding */}
        <div className="border-b border-border bg-accent/40 px-6 py-5 text-center">
          <div className="mx-auto mb-3 flex size-14 items-center justify-center overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
            {clientData?.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={clientData.logoUrl} alt={clientData.name} className="size-full object-cover" />
            ) : (
              <IconShieldCheck className="size-7 text-primary-vibrant" />
            )}
          </div>
          <h1 className="font-heading text-xl font-semibold tracking-tight text-foreground">{clientData?.name}</h1>
          <div className="mt-1 flex items-center justify-center gap-1.5 text-xs text-grey-vibrant">
            {clientData?.websiteUrl ? (
              <a href={clientData.websiteUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 transition-colors hover:text-foreground">
                <span>{new URL(clientData.websiteUrl).hostname}</span>
                <IconExternalLink className="size-3" />
              </a>
            ) : (
              <span>wants to connect with your IRIS account</span>
            )}
            {clientData?.isTrusted && (
              <Badge variant="secondary" className="h-4 px-1.5 py-0 text-[10px]">
                Verified
              </Badge>
            )}
          </div>
        </div>

        {/* User Account Info */}
        <div className="flex items-center justify-between border-b border-border/70 bg-accent/20 px-6 py-3 text-xs">
          <span className="text-grey-vibrant">Authorizing as:</span>
          <span className="font-medium text-foreground">@{authSession?.user?.username || "user"}</span>
        </div>

        {/* Full Account Access Notice */}
        <div className="px-6 py-5">
          <div className="flex items-start gap-3 rounded-xl border border-border/60 bg-accent/10 p-3.5">
            <IconShieldCheck className="mt-0.5 size-4.5 shrink-0 text-primary-vibrant" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground">Full Account Access</p>
              <p className="mt-0.5 text-xs leading-relaxed text-grey-vibrant">This application will be able to verify your identity and access your IRIS account data without scope restrictions.</p>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-border/40 bg-accent/20 p-3 text-[11px] leading-relaxed text-grey-vibrant">
            By clicking <strong className="text-foreground">Authorize</strong>, you allow this application to access your account. You can revoke access at any time in your IRIS Account Settings.
          </div>
        </div>

        {/* Actions Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-border bg-accent/30 px-6 py-4">
          <Button type="button" variant="outline" disabled={isSubmitting} onClick={handleCancel} className="h-9 px-4">
            <IconX className="me-1.5 size-4" />
            Cancel
          </Button>
          <Button type="button" disabled={isSubmitting} onClick={handleAuthorize} className="h-9 bg-primary-vibrant px-5 text-primary-vibrant-foreground hover:bg-primary-vibrant/90">
            {isSubmitting ? (
              <>
                <Spinner className="me-2 size-4" />
                Authorizing...
              </>
            ) : (
              <>
                <IconCheck className="me-1.5 size-4" />
                Authorize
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
