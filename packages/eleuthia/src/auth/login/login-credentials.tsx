"use client"

import React from "react"
import { useTranslations } from "next-intl"
import {
  Alert,
  AlertBody,
  AlertIcon,
  Button,
  Field,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
  Input,
  PasswordInput,
  Spinner,
  cn,
} from "@NamelessLiberty/hephaestus"
import { IconArrowRight, IconDeviceMobile, IconFingerprint } from "@NamelessLiberty/hephaestus/icons"

export interface OAuthLoginProviderItem {
  id: string
  name: string
  icon?: string
}

export interface LoginCredentialsProps {
  identifier: string
  setIdentifier: (val: string) => void
  password: string
  setPassword: (val: string) => void
  showPassword: boolean
  setShowPassword: React.Dispatch<React.SetStateAction<boolean>>
  credentialsError: string | null
  setCredentialsError: (val: string | null) => void
  loading: boolean
  onSubmit: (e: React.FormEvent) => void
  onPasskeyLogin: () => void
  onGenerateQuickConnect: () => void
  oauthProviders?: OAuthLoginProviderItem[]
  onOAuthLogin?: (providerId: string) => void
  header?: React.ReactNode
  footer?: React.ReactNode
  className?: string
  showContinueWith?: boolean
  showPasskey?: boolean
  showQuickConnect?: boolean
  showOAuth?: boolean
  showApiUrl?: boolean
  apiUrl?: string
  onApiUrlChange?: (val: string) => void
  apiUrlLabel?: string
  apiUrlPlaceholder?: string
}

export function LoginCredentials({
  identifier,
  setIdentifier,
  password,
  setPassword,
  showPassword,
  setShowPassword,
  credentialsError,
  setCredentialsError,
  loading,
  onSubmit,
  onPasskeyLogin,
  onGenerateQuickConnect,
  oauthProviders = [],
  onOAuthLogin,
  header,
  footer,
  className,
  showContinueWith = true,
  showPasskey = true,
  showQuickConnect = true,
  showOAuth = true,
  showApiUrl = false,
  apiUrl = "",
  onApiUrlChange,
  apiUrlLabel = "API URL",
  apiUrlPlaceholder = "https://iris.example.com/elysia",
}: LoginCredentialsProps) {
  const t = useTranslations("auth.login")
  const hasAlternateMethods =
    showContinueWith && (showPasskey || showQuickConnect || (showOAuth && oauthProviders.length > 0 && Boolean(onOAuthLogin)))

  return (
    <form onSubmit={onSubmit} className={cn("flex flex-col justify-center gap-5", className)}>
      {header}

      <FieldGroup className="gap-3.5">
        {credentialsError && (
          <Alert priority="ultra" className="items-center">
            <AlertIcon appearance="plain" />
            <AlertBody className="font-medium">{credentialsError}</AlertBody>
          </Alert>
        )}

        {/* Optional API URL Field */}
        {showApiUrl && (
          <Field>
            <FieldLabel htmlFor="login-api-url">{apiUrlLabel}</FieldLabel>
            <Input
              id="login-api-url"
              type="url"
              placeholder={apiUrlPlaceholder}
              disabled={loading}
              suppressHydrationWarning
              value={apiUrl}
              onChange={(e) => {
                onApiUrlChange?.(e.target.value)
                if (credentialsError) setCredentialsError(null)
              }}
              autoComplete="url"
            />
          </Field>
        )}

        {/* Identifier Field */}
        <Field invalid={Boolean(credentialsError)}>
          <FieldLabel htmlFor="identifier">{t("emailOrUsername")}</FieldLabel>
          <Input
            id="identifier"
            type="text"
            placeholder={t("emailOrUsernamePlaceholder")}
            required
            disabled={loading}
            suppressHydrationWarning
            invalid={Boolean(credentialsError)}
            value={identifier}
            onChange={(e) => {
              setIdentifier(e.target.value)
              if (credentialsError) setCredentialsError(null)
            }}
            autoComplete="username"
          />
        </Field>

        {/* Password Field */}
        <Field invalid={Boolean(credentialsError)}>
          <FieldLabel htmlFor="password">{t("password")}</FieldLabel>
          <PasswordInput
            id="password"
            placeholder={t("passwordPlaceholder")}
            required
            disabled={loading}
            suppressHydrationWarning
            invalid={Boolean(credentialsError)}
            revealed={showPassword}
            onRevealedChange={setShowPassword}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value)
              if (credentialsError) setCredentialsError(null)
            }}
            autoComplete="current-password"
          />
        </Field>

        {/* Primary Submit */}
        <Field className="pt-1">
          <Button type="submit" disabled={loading} fullWidth>
            {loading ? <Spinner size="s" /> : <IconArrowRight className="size-4" />}
            <span>{loading ? t("loggingIn") : t("login")}</span>
          </Button>
        </Field>

        {hasAlternateMethods && <FieldSeparator>{t("orContinueWith")}</FieldSeparator>}

        {/* Alternate Auth Methods */}
        {showContinueWith && (showPasskey || showQuickConnect) && (
          <Field className={cn("grid gap-2.5", showPasskey && showQuickConnect ? "grid-cols-2" : "grid-cols-1")}>
            {showPasskey && (
              <Button variant="outline" type="button" disabled={loading} onClick={onPasskeyLogin} fullWidth>
                <IconFingerprint className="size-4 shrink-0" />
                <span className="truncate">{t("passkey")}</span>
              </Button>
            )}
            {showQuickConnect && (
              <Button variant="outline" type="button" disabled={loading} onClick={onGenerateQuickConnect} fullWidth>
                <IconDeviceMobile className="size-4 shrink-0" />
                <span className="truncate">{t("loginWithCode")}</span>
              </Button>
            )}
          </Field>
        )}

        {showContinueWith && showOAuth && oauthProviders.length > 0 && onOAuthLogin && (
          <Field className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {oauthProviders.map((provider) => (
              <Button
                key={provider.id}
                variant="outline"
                type="button"
                disabled={loading}
                onClick={() => onOAuthLogin(provider.id)}
                fullWidth
              >
                <span className="truncate">{provider.name}</span>
              </Button>
            ))}
          </Field>
        )}

        {footer}
      </FieldGroup>
    </form>
  )
}
