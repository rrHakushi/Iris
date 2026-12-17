"use client"

import React, { useState, useEffect, useRef } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { signIn, useSession } from "@NamelessLiberty/eleuthia/context/session-context"
import { Button } from "@NamelessLiberty/hephaestus"
import { IconArrowRight } from "@NamelessLiberty/hephaestus/icons"
import { useTranslations } from "next-intl"
import { startAuthentication } from "@simplewebauthn/browser"
import { elysia } from "@/lib/elysia"
import { useEncryption } from "@NamelessLiberty/akaromi/context/encryption-context"
import { LoginCredentials } from "./login-credentials"
import { LoginQuickConnect } from "./login-quick-connect"
import { LoginMfa, type MfaType } from "./login-mfa"

export type LoginView = "credentials" | "quickconnect" | "mfa"

export interface LoginFormProps {
  header?: React.ReactNode
  footer?: React.ReactNode
  className?: string
  defaultView?: LoginView
  showSignedInBanner?: boolean
  showContinueWith?: boolean
  showPasskey?: boolean
  showQuickConnect?: boolean
  showOAuth?: boolean
  showApiUrl?: boolean
  apiUrl?: string
  defaultApiUrl?: string
  onApiUrlChange?: (url: string) => void
  apiUrlLabel?: string
  apiUrlPlaceholder?: string
  onSuccess?: (result: { apiUrl: string }) => void
}

export function LoginForm({
  header,
  footer,
  className,
  defaultView = "credentials",
  showSignedInBanner = true,
  showContinueWith = true,
  showPasskey = true,
  showQuickConnect = true,
  showOAuth = true,
  showApiUrl = false,
  apiUrl: apiUrlProp,
  defaultApiUrl = "",
  onApiUrlChange,
  apiUrlLabel,
  apiUrlPlaceholder,
  onSuccess,
}: LoginFormProps) {
  const t = useTranslations("auth.login")
  const router = useRouter()
  const searchParams = useSearchParams()
  const callbackUrl = searchParams.get("callbackUrl") || "/"
  const { unlockVault } = useEncryption()
  const { data: session, status: sessionStatus } = useSession()

  const handleContinueToLastApp = () => {
    let target = "/borealis"
    try {
      const saved = window.localStorage.getItem("iris_last_app")
      if (saved && saved.startsWith("/") && !saved.startsWith("//") && !saved.includes("/auth/")) {
        target = saved
      }
    } catch {
      // ignore storage errors
    }
    router.push(target)
  }

  // Form View State
  const [view, setView] = useState<LoginView>(defaultView)

  // Credentials State
  const [internalApiUrl, setInternalApiUrl] = useState(defaultApiUrl)
  const apiUrl = apiUrlProp !== undefined ? apiUrlProp : internalApiUrl
  const handleApiUrlChange = (nextUrl: string) => {
    if (apiUrlProp === undefined) {
      setInternalApiUrl(nextUrl)
    }
    onApiUrlChange?.(nextUrl)
  }

  const [identifier, setIdentifier] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)

  // Status & Feedback
  const [loading, setLoading] = useState(false)
  const [credentialsError, setCredentialsError] = useState<string | null>(null)
  const [mfaError, setMfaError] = useState<string | null>(null)
  const [quickConnectError, setQuickConnectError] = useState<string | null>(null)

  // MFA Challenge State
  const [mfaTicket, setMfaTicket] = useState<string | null>(null)
  const [allowedMfaTypes, setAllowedMfaTypes] = useState<MfaType[]>([])
  const [activeMfaType, setActiveMfaType] = useState<MfaType>("totp")
  const [mfaCode, setMfaCode] = useState("")
  const [emailCooldown, setEmailCooldown] = useState(0)

  // Quick-Connect State
  const [quickConnectCode, setQuickConnectCode] = useState<string | null>(null)
  const [quickConnectSessionToken, setQuickConnectSessionToken] = useState<string | null>(null)
  const quickConnectPollingRef = useRef<NodeJS.Timeout | null>(null)

  // Configured External OAuth Login Providers
  const [oauthProviders, setOauthProviders] = useState<Array<{ id: string; name: string; icon?: string }>>([])

  useEffect(() => {
    let cancelled = false
    elysia.eleuthia.auth.oauth.providers
      .get()
      .then((res: any) => {
        if (!cancelled && res.data?.providers) {
          setOauthProviders(res.data.providers)
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  // Handle OAuth callback MFA handoff or error query params
  useEffect(() => {
    const ticketParam = searchParams.get("mfaTicket")
    const typesParam = searchParams.get("mfaTypes")
    const errorParam = searchParams.get("error")

    if (ticketParam) {
      const rawTypes = (typesParam ? typesParam.split(",").filter(Boolean) : ["totp"]) as MfaType[]
      const types = (showPasskey ? rawTypes : rawTypes.filter((t) => t !== "passkey")) as MfaType[]
      setMfaTicket(ticketParam)
      setAllowedMfaTypes(types.length > 0 ? types : ["totp"])
      setActiveMfaType(types[0] || "totp")
      setMfaError(null)
      setMfaCode("")
      setView("mfa")
    } else if (errorParam === "oauth_not_linked") {
      setCredentialsError("This external account is not linked to any IRIS account. Sign in with your password and link it in Settings.")
    } else if (errorParam) {
      setCredentialsError(errorParam)
    }
  }, [searchParams])

  // Email resend cooldown timer
  useEffect(() => {
    if (emailCooldown <= 0) return
    const timer = setInterval(() => {
      setEmailCooldown((prev) => prev - 1)
    }, 1000)
    return () => clearInterval(timer)
  }, [emailCooldown])

  // Clean, lifecycle-managed QuickConnect polling
  useEffect(() => {
    if (view !== "quickconnect" || !quickConnectSessionToken) {
      if (quickConnectPollingRef.current) {
        clearInterval(quickConnectPollingRef.current)
        quickConnectPollingRef.current = null
      }
      return
    }

    let isPolling = true

    const poll = async () => {
      if (document.hidden) return

      try {
        const statusRes = await elysia.eleuthia.auth.qc.status.get({
          query: { sessionToken: quickConnectSessionToken },
        })

        if (!isPolling) return

        if (statusRes.data && (statusRes.data as any).status === "approved") {
          if (quickConnectPollingRef.current) {
            clearInterval(quickConnectPollingRef.current)
            quickConnectPollingRef.current = null
          }

          const signRes = await signIn("credentials", {
            redirect: false,
            isLoginCode: "true",
            loginCode: quickConnectSessionToken,
          })

          if (signRes?.ok) {
            handleSafeRedirect()
          }
        } else if (statusRes.data && (statusRes.data as any).status === "expired") {
          if (quickConnectPollingRef.current) {
            clearInterval(quickConnectPollingRef.current)
            quickConnectPollingRef.current = null
          }
          setQuickConnectError(t("deviceCodeExpired"))
        }
      } catch {
        // Ignore polling glitches
      }
    }

    poll()
    quickConnectPollingRef.current = setInterval(poll, 3000)

    const handleVisibilityChange = () => {
      if (!document.hidden && isPolling) {
        poll()
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange)

    return () => {
      isPolling = false
      if (quickConnectPollingRef.current) {
        clearInterval(quickConnectPollingRef.current)
        quickConnectPollingRef.current = null
      }
      document.removeEventListener("visibilitychange", handleVisibilityChange)
    }
  }, [view, quickConnectSessionToken])

  const handleSafeRedirect = () => {
    onSuccess?.({ apiUrl })
    let safeUrl = "/"
    if (callbackUrl.startsWith("/")) {
      safeUrl = callbackUrl
    } else {
      try {
        const url = new URL(callbackUrl)
        if (url.origin === window.location.origin) {
          safeUrl = callbackUrl
        }
      } catch {
        safeUrl = "/"
      }
    }
    router.push(safeUrl)
    router.refresh()
  }

  /**
   * Primary Login via NextAuth Credentials (Cookies Only)
   */
  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setCredentialsError(null)
    setLoading(true)

    const cleanId = identifier.trim().toLowerCase()

    try {
      const res: any = await signIn("credentials", {
        redirect: false,
        identifier: cleanId,
        password,
      })

      if (res?.mfaRequired && res?.mfaTicket) {
        setMfaTicket(res.mfaTicket)
        const rawTypes = (res.allowedMfaTypes || ["totp"]) as MfaType[]
        const types = (showPasskey ? rawTypes : rawTypes.filter((t) => t !== "passkey")) as MfaType[]
        setAllowedMfaTypes(types.length > 0 ? types : ["totp"])
        setActiveMfaType(types[0] || "totp")
        setMfaError(null)
        setMfaCode("")
        setView("mfa")
        setLoading(false)
        return
      }

      if (res?.error) {
        try {
          const parsed = JSON.parse(res.error)
          if ((parsed.error === "MFA_REQUIRED" || parsed.mfaRequired) && parsed.mfaTicket) {
            setMfaTicket(parsed.mfaTicket)
            const types = (parsed.allowedMfaTypes || ["totp"]) as MfaType[]
            setAllowedMfaTypes(types)
            setActiveMfaType(types[0] || "totp")
            setMfaError(null)
            setMfaCode("")
            setView("mfa")
            setLoading(false)
            return
          }
        } catch {
          // Standard credentials failure
        }

        setCredentialsError(t("invalidCredentials"))
        setLoading(false)
        return
      }

      if (res?.ok) {
        if (password) {
          try {
            await unlockVault(password)
          } catch {
            // Separate encryption password required; vault remains locked
          }
        }
        handleSafeRedirect()
      }
    } catch (err: any) {
      setCredentialsError(err.message || t("invalidCredentials"))
      setLoading(false)
    }
  }

  /**
   * Submit MFA Challenge through NextAuth Credentials Provider
   */
  const handleMfaSubmit = async (e?: React.FormEvent, codeOverride?: string) => {
    e?.preventDefault()
    const codeToSubmit = (codeOverride ?? mfaCode).trim()
    if (!mfaTicket || !codeToSubmit) return
    setMfaError(null)
    setLoading(true)

    try {
      const res = await signIn("credentials", {
        redirect: false,
        mfaTicket,
        mfaType: activeMfaType,
        mfaCode: codeToSubmit,
      })

      if (res?.error) {
        setMfaError(t("mfaFailed"))
        setLoading(false)
        return
      }

      if (res?.ok) {
        if (password) {
          try {
            await unlockVault(password)
          } catch {
            // Ignored if separate password required
          }
        }
        handleSafeRedirect()
      }
    } catch (err: any) {
      setMfaError(err.message || t("mfaFailed"))
      setLoading(false)
    }
  }

  /**
   * Send Email OTP Code
   */
  const handleSendEmailOtp = async () => {
    if (!mfaTicket || emailCooldown > 0 || loading) return
    setLoading(true)
    setMfaError(null)

    try {
      const { data, error } = await elysia.eleuthia.auth.twofactor.email.send.post({
        mfaTicket,
      })

      if (error || !data) {
        setMfaError(t("failedSendEmailOtp"))
      } else {
        setEmailCooldown(60)
      }
    } catch {
      setMfaError(t("failedReachMailService"))
    } finally {
      setLoading(false)
    }
  }

  /**
   * Passwordless Passkey Login
   */
  const handlePasskeyLogin = async () => {
    setLoading(true)
    setCredentialsError(null)

    try {
      const cleanId = identifier.trim().toLowerCase()
      const { data, error } = await elysia.eleuthia.auth.twofactor.passkeys.login.post(cleanId ? { identifier: cleanId } : {})

      if (error || !data) {
        throw new Error("FAILED_LOAD_PASSKEY_OPTIONS")
      }

      const assertion = await startAuthentication({
        optionsJSON: data as any,
      })

      const res = await signIn("credentials", {
        redirect: false,
        isPasskeyOnly: "true",
        passkeyResponse: JSON.stringify(assertion),
      })

      if (res?.error) {
        throw new Error(res.error)
      }

      if (res?.ok) {
        handleSafeRedirect()
      }
    } catch (err: any) {
      if (err.name === "NotAllowedError" || err.message?.includes("NotAllowedError")) {
        setCredentialsError(t("passkeyCancelled"))
      } else if (err.message === "FAILED_LOAD_PASSKEY_OPTIONS") {
        setCredentialsError(t("failedLoadPasskeyOptions"))
      } else {
        setCredentialsError(t("passkeyFailed"))
      }
    } finally {
      setLoading(false)
    }
  }

  /**
   * Quick-Connect Device Code Generator
   */
  const handleGenerateQuickConnect = async (customIdentifier?: string) => {
    setView("quickconnect")
    setLoading(true)
    setQuickConnectError(null)

    try {
      const targetIdent = (customIdentifier ?? identifier).trim() || undefined
      const { data, error } = await elysia.eleuthia.auth.qc.generate.post({
        userIdentifier: targetIdent,
      })
      if (error || !data) {
        throw new Error(t("failedGenerateCode"))
      }

      const sessionToken = data.sessionToken
      setQuickConnectCode(data.code || sessionToken)
      setQuickConnectSessionToken(sessionToken)
      setLoading(false)
    } catch (err: any) {
      setQuickConnectError(err.message || t("failedGenerateCode"))
      setLoading(false)
    }
  }

  return (
    <>
      {showSignedInBanner && view === "credentials" && sessionStatus === "authenticated" && session?.user && (
        <div className="flex items-center justify-between gap-3 rounded-(--radius-lg) border border-(--color-primary-vibrant)/30 bg-(--color-primary-vibrant)/10 p-3">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-(--foreground)">
              Already signed in as <span className="font-semibold text-(--color-primary-vibrant)">{session.user.username || session.user.name || session.user.email}</span>
            </p>
            <p className="text-[11px] text-(--color-grey-vibrant)">Continue to your last visited app</p>
          </div>
          <Button type="button" size="s" onClick={handleContinueToLastApp} className="shrink-0">
            <span>Continue</span>
            <IconArrowRight className="size-3.5" />
          </Button>
        </div>
      )}

      {view === "credentials" && (
        <LoginCredentials
          identifier={identifier}
          setIdentifier={setIdentifier}
          password={password}
          setPassword={setPassword}
          showPassword={showPassword}
          setShowPassword={setShowPassword}
          credentialsError={credentialsError}
          setCredentialsError={setCredentialsError}
          loading={loading}
          onSubmit={handleCredentialsSubmit}
          onPasskeyLogin={handlePasskeyLogin}
          onGenerateQuickConnect={() => handleGenerateQuickConnect()}
          oauthProviders={oauthProviders}
          onOAuthLogin={(providerId) => {
            const startUrl = new URL(`${window.location.origin}/elysia/eleuthia/auth/oauth/${encodeURIComponent(providerId)}/start`)
            startUrl.searchParams.set("mode", "login")
            if (callbackUrl && callbackUrl !== "/") {
              startUrl.searchParams.set("callbackUrl", callbackUrl)
            }
            window.location.href = startUrl.toString()
          }}
          header={header}
          footer={footer}
          className={className}
          showContinueWith={showContinueWith}
          showPasskey={showPasskey}
          showQuickConnect={showQuickConnect}
          showOAuth={showOAuth}
          showApiUrl={showApiUrl}
          apiUrl={apiUrl}
          onApiUrlChange={handleApiUrlChange}
          apiUrlLabel={apiUrlLabel}
          apiUrlPlaceholder={apiUrlPlaceholder}
        />
      )}

      {view === "quickconnect" && (
        <LoginQuickConnect
          code={quickConnectCode}
          loading={loading}
          errorMessage={quickConnectError}
          initialIdentifier={identifier}
          onSendNotification={async (targetIdent) => {
            await handleGenerateQuickConnect(targetIdent)
          }}
          onBack={() => {
            setView("credentials")
            setQuickConnectSessionToken(null)
            setQuickConnectCode(null)
            setQuickConnectError(null)
          }}
        />
      )}

      {view === "mfa" && (
        <LoginMfa
          identifier={identifier.trim() || undefined}
          allowedTypes={allowedMfaTypes}
          activeType={activeMfaType}
          setActiveType={setActiveMfaType}
          mfaCode={mfaCode}
          setMfaCode={setMfaCode}
          loading={loading}
          errorMessage={mfaError}
          emailCooldown={emailCooldown}
          onSubmit={handleMfaSubmit}
          onSendEmailOtp={handleSendEmailOtp}
          onRetryPasskey={async () => {
            setLoading(true)
            setMfaError(null)
            try {
              const cleanId = identifier.trim().toLowerCase()
              const { data, error } = await elysia.eleuthia.auth.twofactor.passkeys.login.post(cleanId ? { identifier: cleanId } : {})
              if (error || !data) {
                throw new Error("FAILED_LOAD_PASSKEY_OPTIONS")
              }
              const assertion = await startAuthentication({
                optionsJSON: data as any,
              })
              const res = await signIn("credentials", {
                redirect: false,
                mfaTicket,
                mfaType: "passkey",
                passkeyResponse: JSON.stringify(assertion),
              })
              if (res?.error) {
                throw new Error(res.error)
              }
              if (res?.ok) {
                handleSafeRedirect()
              }
            } catch (err: any) {
              if (err.name === "NotAllowedError" || err.message?.includes("NotAllowedError")) {
                setMfaError(t("passkeyVerificationCancelled"))
              } else if (err.message === "FAILED_LOAD_PASSKEY_OPTIONS") {
                setMfaError(t("failedLoadPasskeyOptions"))
              } else {
                setMfaError(t("passkeyFailed"))
              }
            } finally {
              setLoading(false)
            }
          }}
          onBack={() => {
            setView("credentials")
            setMfaTicket(null)
            setMfaCode("")
            setMfaError(null)
          }}
        />
      )}
    </>
  )
}
