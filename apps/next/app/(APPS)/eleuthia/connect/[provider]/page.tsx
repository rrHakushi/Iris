"use client"

import React, { useEffect, useState, useCallback } from "react"
import { useParams, useSearchParams } from "next/navigation"
import { Button } from "@NamelessLiberty/hephaestus"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@NamelessLiberty/hephaestus"
import { Spinner } from "@NamelessLiberty/hephaestus"
import { IconPlugConnected, IconAlertCircle, IconCheck, IconLogin, IconRefresh } from "@NamelessLiberty/hephaestus/icons"
import { elysia } from "@/lib/elysia"
import { useTranslations } from "next-intl"

export default function EleuthiaProviderConnectPage(): React.JSX.Element {
  const tUi = useTranslations("eleuthia.connect")
  const t = useTranslations("eleuthia.connect")
  const params = useParams<{ provider: string }>()
  const searchParams = useSearchParams()
  const provider = (params?.provider || "discord").toLowerCase()
  const providerLabel = provider.replace(/[-_]/g, " ").toUpperCase()
  const token = searchParams.get("token")
  const connectedParam = searchParams.get("connected")
  const statusParam = searchParams.get("status")
  const errorParam = searchParams.get("error") || searchParams.get("message")

  const [status, setStatus] = useState<"loading" | "connected" | "unauthenticated" | "error">("loading")
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [closeBlocked, setCloseBlocked] = useState(false)

  const handleCloseTab = useCallback(() => {
    window.close()
    window.setTimeout(() => {
      if (!window.closed) {
        setCloseBlocked(true)
      }
    }, 150)
  }, [])

  const initiateOAuth = useCallback(async () => {
    if (connectedParam || statusParam === "connected") {
      setStatus("connected")
      window.close()
      return
    }

    if (errorParam || statusParam === "error") {
      setStatus("error")
      setErrorMessage(errorParam ? decodeURIComponent(errorParam) : `Failed to connect ${providerLabel}.`)
      return
    }

    if (!token) {
      setStatus("error")
      setErrorMessage("Missing connection token. Please run /eleuthia connect in Discord to generate a new link.")
      return
    }

    setStatus("loading")
    setErrorMessage(null)

    try {
      const returnTo = `${window.location.origin}/eleuthia/connect/${provider}`
      const { data, error, response } = await elysia.eleuthia.connections({ connectionId: provider }).auth.get({
        query: { returnTo },
      })

      if (response?.status === 401) {
        setStatus("unauthenticated")
        return
      }

      if (response?.status === 400) {
        // Non-OAuth providers (API key / credentials) are configured in the Settings modal
        window.location.href = `${window.location.origin}/?tab=connections`
        return
      }

      if (error || !data?.url) {
        throw new Error((error as { value?: { message?: string } })?.value?.message || `Failed to start ${providerLabel} authorization.`)
      }

      window.location.href = data.url
    } catch (err: unknown) {
      setStatus("error")
      setErrorMessage(err instanceof Error ? err.message : `Something went wrong while connecting ${providerLabel}.`)
    }
  }, [connectedParam, errorParam, provider, providerLabel, statusParam, token])

  useEffect(() => {
    void initiateOAuth()
  }, [initiateOAuth])

  return (
    <main className="p-4 sm:p-6 flex min-h-svh w-full items-center justify-center bg-background">
      <Card className="max-w-md w-full border-border/60 bg-surface/90 shadow-lg">
        <CardHeader className="text-center">
          <div className="mb-2 size-12 rounded-2xl border-primary/30 mx-auto flex items-center justify-center border bg-primary-vibrant/10 text-primary-vibrant">
            <IconPlugConnected className="size-6" />
          </div>
          <CardTitle className="text-lg font-bold">Connect {providerLabel} to Eleuthia</CardTitle>
          <CardDescription className="text-xs">Link your {providerLabel} account with your Eleuthia profile.</CardDescription>
        </CardHeader>

        <CardContent className="py-4 flex flex-col items-center justify-center text-center">
          {status === "loading" && (
            <div className="gap-3 flex flex-col items-center">
              <Spinner className="size-6 text-primary-vibrant" />
              <p className="text-xs text-grey-vibrant">Redirecting you to {providerLabel} authorization...</p>
            </div>
          )}

          {status === "connected" && (
            <div className="gap-2 text-emerald-500 flex flex-col items-center">
              <IconCheck className="size-6" />
              <p className="text-sm font-medium text-foreground">Connected {providerLabel} to Eleuthia!</p>
              <p className="text-xs text-grey-vibrant">{closeBlocked ? tUi("closeBlockedNotice") : tUi("canCloseTabNow")}</p>
            </div>
          )}

          {status === "unauthenticated" && (
            <div className="gap-2 flex flex-col items-center">
              <p className="text-sm font-medium text-foreground">{t("signInRequired")}</p>
              <p className="text-xs text-grey-vibrant">Log in to your Eleuthia account first, then return here or click retry to finish linking {providerLabel}.</p>
            </div>
          )}

          {status === "error" && (
            <div className="gap-2 flex flex-col items-center text-negative-vibrant">
              <IconAlertCircle className="size-6" />
              <p className="text-xs font-medium">{errorMessage || `Unable to start ${providerLabel} connection.`}</p>
            </div>
          )}
        </CardContent>

        <CardFooter className="gap-2 sm:flex-row sm:justify-center flex flex-col">
          {status === "connected" && (
            <>
              <Button
                size="s"
                onClick={() => {
                  window.location.href = "/?tab=connections"
                }}
                className="gap-1.5 sm:w-auto w-full"
              >
                <IconPlugConnected className="size-4" />
                <span>{t("openConnections")}</span>
              </Button>
              <Button variant="outline" size="s" onClick={handleCloseTab} className="gap-1.5 sm:w-auto w-full">
                <span>{t("closeTab")}</span>
              </Button>
            </>
          )}

          {status === "unauthenticated" && (
            <>
              <Button size="s" onClick={() => window.open("/eleuthia/auth/login", "_blank", "noopener,noreferrer")} className="gap-1.5 sm:w-auto w-full">
                <IconLogin className="size-4" />
                <span>{t("signInToEleuthia")}</span>
              </Button>
              <Button variant="outline" size="s" onClick={() => void initiateOAuth()} className="gap-1.5 sm:w-auto w-full">
                <IconRefresh className="size-4" />
                <span>{t("retry")}</span>
              </Button>
            </>
          )}

          {status === "error" && (
            <Button variant="outline" size="s" onClick={() => void initiateOAuth()} className="gap-1.5">
              <IconRefresh className="size-4" />
              <span>{t("tryAgain")}</span>
            </Button>
          )}
        </CardFooter>
      </Card>
    </main>
  )
}
