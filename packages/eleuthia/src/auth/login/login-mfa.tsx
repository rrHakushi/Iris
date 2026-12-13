"use client"

import React from "react"
import { useTranslations } from "next-intl"
import {
  Alert,
  AlertBody,
  AlertIcon,
  Badge,
  Button,
  Field,
  FieldGroup,
  Input,
  InputCode,
  InputCodeGroup,
  InputCodeSeparator,
  InputCodeSlot,
  Spinner,
  cn,
} from "@NamelessLiberty/hephaestus"
import { IconArrowLeft, IconFingerprint, IconKey, IconMail, IconSend, IconShieldCheck, IconShieldCode } from "@NamelessLiberty/hephaestus/icons"

export type MfaType = "totp" | "email" | "passkey" | "backup_code"

export interface LoginMfaProps {
  identifier?: string
  allowedTypes: MfaType[]
  activeType: MfaType
  setActiveType: (type: MfaType) => void
  mfaCode: string
  setMfaCode: (code: string) => void
  loading: boolean
  errorMessage: string | null
  emailCooldown: number
  onSubmit: (e?: React.FormEvent, codeOverride?: string) => void
  onSendEmailOtp: () => void
  onRetryPasskey: () => void
  onBack: () => void
}

const MFA_META: Record<
  MfaType,
  {
    icon: React.ComponentType<{ className?: string }>
    labelKey: "authenticatorShort" | "emailShort" | "passkeyShort" | "backupShort"
  }
> = {
  totp: { icon: IconShieldCode, labelKey: "authenticatorShort" },
  email: { icon: IconMail, labelKey: "emailShort" },
  passkey: { icon: IconFingerprint, labelKey: "passkeyShort" },
  backup_code: { icon: IconKey, labelKey: "backupShort" },
}

export function LoginMfa({
  identifier,
  allowedTypes,
  activeType,
  setActiveType,
  mfaCode,
  setMfaCode,
  loading,
  errorMessage,
  emailCooldown,
  onSubmit,
  onSendEmailOtp,
  onRetryPasskey,
  onBack,
}: LoginMfaProps) {
  const t = useTranslations("auth.login")

  const handleOtpChange = (value: string) => {
    const cleaned = value.replace(/[^0-9]/g, "").slice(0, 6)
    setMfaCode(cleaned)
    if (activeType !== "totp" && cleaned.length === 6 && !loading) {
      onSubmit(undefined, cleaned)
    }
  }

  return (
    <div className="flex flex-col justify-center gap-6">
      {/* Step Header */}
      <div className="flex flex-col items-start gap-2.5 text-start">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">
            <IconShieldCheck />
            <span>{t("stepTwoOfTwo")}</span>
          </Badge>
          {identifier && <span className="truncate text-xs text-(--color-grey-vibrant)">{t("signingInAs", { identifier })}</span>}
        </div>
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-(--foreground) sm:text-3xl">{t("mfaVerification")}</h1>
          <p className="text-xs leading-relaxed text-balance text-(--color-grey-vibrant) sm:text-sm">{t("mfaInstructions")}</p>
        </div>
      </div>

      <FieldGroup className="gap-4">
        {errorMessage && (
          <Alert priority="ultra" className="items-center">
            <AlertIcon appearance="plain" />
            <AlertBody className="font-medium">{errorMessage}</AlertBody>
          </Alert>
        )}

        {/* Method Selector */}
        {allowedTypes.length > 1 && (
          <div className="grid grid-cols-2 gap-1.5 rounded-(--radius-lg) border border-(--border) bg-(--accent)/40 p-1 sm:flex">
            {allowedTypes.map((type) => {
              const meta = MFA_META[type]
              const Icon = meta.icon
              const isActive = activeType === type
              return (
                <button
                  key={type}
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setActiveType(type)
                    setMfaCode("")
                    if (type === "email" && emailCooldown === 0) {
                      onSendEmailOtp()
                    }
                  }}
                  className={cn(
                    "flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-(--radius-md) px-2.5 py-2 text-xs font-medium transition-all",
                    isActive ? "bg-(--surface) text-(--foreground) shadow-(--shadow-sm)" : "text-(--color-grey-vibrant) hover:text-(--foreground)"
                  )}
                >
                  <Icon className="size-3.5 shrink-0" />
                  <span className="truncate">{t(meta.labelKey)}</span>
                </button>
              )
            })}
          </div>
        )}

        {/* TOTP Entry */}
        {activeType === "totp" && (
          <form onSubmit={(e) => onSubmit(e)} className="flex flex-col gap-4">
            <p className="text-xs text-(--color-grey-vibrant) sm:text-sm">{t("enterOtpFromApp")}</p>
            <div className="flex justify-center py-1">
              <InputCode maxLength={6} value={mfaCode} onChange={handleOtpChange} disabled={loading} autoFocus pattern={/[0-9]/}>
                <InputCodeGroup>
                  <InputCodeSlot index={0} />
                  <InputCodeSlot index={1} />
                  <InputCodeSlot index={2} />
                </InputCodeGroup>
                <InputCodeSeparator />
                <InputCodeGroup>
                  <InputCodeSlot index={3} />
                  <InputCodeSlot index={4} />
                  <InputCodeSlot index={5} />
                </InputCodeGroup>
              </InputCode>
            </div>
            <Button type="submit" disabled={loading || mfaCode.length < 6} fullWidth>
              {loading ? <Spinner size="s" /> : null}
              <span>{t("verify")}</span>
            </Button>
          </form>
        )}

        {/* Email OTP Entry */}
        {activeType === "email" && (
          <form onSubmit={(e) => onSubmit(e)} className="flex flex-col gap-4">
            <p className="text-xs text-(--color-grey-vibrant) sm:text-sm">{t("otpSentToPrimaryEmail")}</p>
            <div className="flex justify-center py-1">
              <InputCode maxLength={6} value={mfaCode} onChange={handleOtpChange} disabled={loading} autoFocus pattern={/[0-9]/}>
                <InputCodeGroup>
                  <InputCodeSlot index={0} />
                  <InputCodeSlot index={1} />
                  <InputCodeSlot index={2} />
                </InputCodeGroup>
                <InputCodeSeparator />
                <InputCodeGroup>
                  <InputCodeSlot index={3} />
                  <InputCodeSlot index={4} />
                  <InputCodeSlot index={5} />
                </InputCodeGroup>
              </InputCode>
            </div>

            <div className="flex items-center justify-between text-xs text-(--color-grey-vibrant)">
              {emailCooldown > 0 ? (
                <span>{t("resendInSeconds", { seconds: emailCooldown })}</span>
              ) : (
                <Button type="button" variant="link" size="xs" disabled={loading} onClick={onSendEmailOtp} className="px-0">
                  <IconSend className="size-3.5" />
                  <span>{t("resendEmail")}</span>
                </Button>
              )}
            </div>

            <Button type="submit" disabled={loading || mfaCode.length < 6} fullWidth>
              {loading ? <Spinner size="s" /> : null}
              <span>{t("verify")}</span>
            </Button>
          </form>
        )}

        {/* Passkey MFA */}
        {activeType === "passkey" && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col items-center gap-3 rounded-(--radius-lg) border border-(--border) bg-(--accent)/30 p-5 text-center">
              <div className="flex size-12 items-center justify-center rounded-(--radius-lg) border border-(--border) bg-(--surface) shadow-(--shadow-sm)">
                <IconFingerprint className="size-6 text-(--foreground)" />
              </div>
              <p className="text-xs leading-relaxed text-(--color-grey-vibrant) sm:text-sm">{t("passkeyPromptHint")}</p>
            </div>
            <Button type="button" disabled={loading} onClick={onRetryPasskey} fullWidth>
              {loading ? <Spinner size="s" /> : <IconFingerprint className="size-4" />}
              <span>{t("retryPasskey")}</span>
            </Button>
          </div>
        )}

        {/* Backup Recovery Code */}
        {activeType === "backup_code" && (
          <form onSubmit={(e) => onSubmit(e)} className="flex flex-col gap-4">
            <p className="text-xs text-(--color-grey-vibrant) sm:text-sm">{t("enterTenCharBackup")}</p>
            <Field>
              <Input
                type="text"
                required
                maxLength={10}
                disabled={loading}
                suppressHydrationWarning
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value.trim().toUpperCase())}
                placeholder="A1B2C3D4E5"
                className="text-center font-mono tracking-[0.25em]"
                autoFocus
              />
            </Field>
            <Button type="submit" disabled={loading || mfaCode.length < 8} fullWidth>
              {loading ? <Spinner size="s" /> : null}
              <span>{t("submitRecoveryCode")}</span>
            </Button>
          </form>
        )}

        <Button type="button" variant="ghost" size="s" disabled={loading} onClick={onBack} className="w-fit self-start">
          <IconArrowLeft className="size-3.5" />
          <span>{t("backToCredentials")}</span>
        </Button>
      </FieldGroup>
    </div>
  )
}
