"use client"

import React, { useState } from "react"
import { useTranslations } from "next-intl"
import { Alert, AlertBody, AlertIcon, Button, FieldGroup, Input, Spinner } from "@NamelessLiberty/hephaestus"
import { IconArrowLeft, IconCheck, IconSend } from "@NamelessLiberty/hephaestus/icons"

export interface LoginQuickConnectProps {
  code: string | null
  loading: boolean
  errorMessage: string | null
  initialIdentifier?: string
  onSendNotification?: (userIdentifier: string) => Promise<void>
  onBack: () => void
}

export function LoginQuickConnect({ code, loading, errorMessage, initialIdentifier = "", onSendNotification, onBack }: LoginQuickConnectProps) {
  const t = useTranslations("auth.login")
  const [userIdentifier, setUserIdentifier] = useState(initialIdentifier)
  const [isSendingPrompt, setIsSendingPrompt] = useState(false)
  const [promptSuccess, setPromptSuccess] = useState(false)

  const handleSendPrompt = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!userIdentifier.trim() || !onSendNotification) return

    setIsSendingPrompt(true)
    setPromptSuccess(false)
    try {
      await onSendNotification(userIdentifier.trim())
      setPromptSuccess(true)
    } finally {
      setIsSendingPrompt(false)
    }
  }

  return (
    <div className="gap-6 flex flex-col justify-center">
      <div className="gap-1 flex flex-col items-start text-start">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl text-(--foreground)">{t("loginWithCode")}</h1>
        <p className="text-xs leading-relaxed sm:text-sm text-balance text-(--color-grey-vibrant)">{t("toLogInOpenSettings")}</p>
      </div>

      <FieldGroup className="gap-4">
        {errorMessage && (
          <Alert priority="ultra" className="items-center">
            <AlertIcon appearance="plain" />
            <AlertBody className="font-medium">{errorMessage}</AlertBody>
          </Alert>
        )}

        {loading ? (
          <div className="gap-3 py-8 flex flex-col items-center rounded-(--radius-lg) border border-(--border) bg-(--accent)/30">
            <Spinner size="l" />
            <span className="text-xs text-(--color-grey-vibrant)">{t("generatingCode")}</span>
          </div>
        ) : (
          <div className="px-5 py-4 flex items-center justify-center rounded-(--radius-lg) border border-(--border) bg-(--accent)/40">
            <span className="text-2xl font-bold sm:text-3xl font-mono tracking-[0.22em] text-(--foreground) select-all">{code}</span>
          </div>
        )}

        <div className="gap-2 text-xs flex items-center text-(--color-grey-vibrant)">
          <span className="size-2 animate-pulse rounded-full bg-(--color-positive-vibrant)" />
          <span>{t("waitingForAuth")}</span>
        </div>

        {/* Send Prompt to Account Device */}
        {onSendNotification && (
          <form onSubmit={handleSendPrompt} className="space-y-2 pt-4 border-t border-(--border)/50">
            <span className="text-xs font-medium block text-start text-(--color-grey-vibrant)">{t("sendPromptToDevice")}</span>
            <div className="gap-2 flex items-center">
              <Input
                type="text"
                placeholder={t("sendPromptPlaceholder")}
                value={userIdentifier}
                suppressHydrationWarning
                onChange={(e) => {
                  setUserIdentifier(e.target.value)
                  setPromptSuccess(false)
                }}
                className="flex-1"
              />
              <Button type="submit" disabled={isSendingPrompt || !userIdentifier.trim()} className="shrink-0">
                {isSendingPrompt ? <Spinner size="s" /> : promptSuccess ? <IconCheck className="size-3.5" /> : <IconSend className="size-3.5" />}
                <span>{t("sendPromptButton")}</span>
              </Button>
            </div>
            {promptSuccess && <span className="text-xs font-medium block text-start text-(--color-positive-vibrant)">{t("promptSent")}</span>}
          </form>
        )}

        <Button type="button" variant="ghost" size="s" onClick={onBack} className="w-fit self-start">
          <IconArrowLeft className="size-3.5" />
          <span>{t("backToCredentials")}</span>
        </Button>
      </FieldGroup>
    </div>
  )
}
