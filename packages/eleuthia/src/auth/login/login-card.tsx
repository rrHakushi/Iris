"use client"

import React from "react"
import { useTranslations } from "next-intl"
import { AuthCard, type AuthCardProps } from "../auth-card"
import { AuthFooterLink, type AuthFooterLinkProps } from "../auth-footer-link"
import { AuthHeader, type AuthHeaderProps } from "../auth-header"
import { LoginForm, type LoginFormProps } from "./login-form"

export interface LoginCardProps extends Omit<AuthCardProps, "children"> {
  /** Whether to show the registration link in the footer. Defaults to `true`. */
  allowRegistration?: boolean
  /** Whether to render the footer section. Defaults to `true`. */
  showFooter?: boolean
  /** Whether to show the "Or continue with" section and alternate login options. Defaults to `true`. */
  showContinueWith?: boolean
  /** Whether to show the Passkey login button. Defaults to `true`. */
  showPasskey?: boolean
  /** Whether to show the Quick Connect button. Defaults to `true`. */
  showQuickConnect?: boolean
  /** Whether to show external OAuth provider buttons. Defaults to `true`. */
  showOAuth?: boolean
  /** Whether to show the optional API URL input field. Defaults to `false`. */
  showApiUrl?: boolean
  /** Controlled API URL value when `showApiUrl` is `true`. */
  apiUrl?: string
  /** Initial uncontrolled API URL value. Defaults to `""`. */
  defaultApiUrl?: string
  /** Callback fired when the API URL changes. */
  onApiUrlChange?: (url: string) => void
  /** Label for the optional API URL field. */
  apiUrlLabel?: string
  /** Placeholder for the optional API URL field. */
  apiUrlPlaceholder?: string
  /** Destination URL for the registration link. Defaults to `"/eleuthia/auth/register"`. */
  registerHref?: string
  /** Optional custom heading title. Defaults to the localized login welcome title. */
  title?: string
  /** Optional custom heading description. Defaults to the localized login description. */
  description?: string
  /** Optional badge text rendered above the heading. */
  badgeText?: string
  /** Additional props forwarded to the default {@link AuthHeader}. */
  headerProps?: Partial<AuthHeaderProps>
  /** Additional props forwarded to the default {@link AuthFooterLink}. */
  footerProps?: Partial<AuthFooterLinkProps>
  /** Additional props forwarded to {@link LoginForm}. */
  formProps?: Omit<LoginFormProps, "header" | "footer">
  /** Optional custom header element replacing the default {@link AuthHeader}. */
  header?: React.ReactNode
  /** Optional custom footer element replacing the default {@link AuthFooterLink}. */
  footer?: React.ReactNode
}

/**
 * Standalone Eleuthia login card that can be embedded anywhere.
 */
export function LoginCard({
  allowRegistration = true,
  showFooter = true,
  showContinueWith = true,
  showPasskey = true,
  showQuickConnect = true,
  showOAuth = true,
  showApiUrl = false,
  apiUrl,
  defaultApiUrl,
  onApiUrlChange,
  apiUrlLabel,
  apiUrlPlaceholder,
  registerHref = "/eleuthia/auth/register",
  title,
  description,
  badgeText,
  headerProps,
  footerProps,
  formProps,
  header,
  footer,
  ...props
}: LoginCardProps) {
  const t = useTranslations("auth.login")

  const resolvedHeader = header ?? (
    <AuthHeader
      title={title ?? t("welcomeBack")}
      description={description ?? t("loginToIris")}
      badgeText={badgeText}
      {...headerProps}
    />
  )

  const resolvedFooter = !showFooter
    ? undefined
    : footer !== undefined
      ? footer
      : allowRegistration
        ? (
            <AuthFooterLink
              promptText={t("dontHaveAccount")}
              linkText={t("signUp")}
              href={registerHref}
              {...footerProps}
            />
          )
        : undefined

  return (
    <AuthCard {...props}>
      <LoginForm
        header={resolvedHeader}
        footer={resolvedFooter}
        showContinueWith={showContinueWith}
        showPasskey={showPasskey}
        showQuickConnect={showQuickConnect}
        showOAuth={showOAuth}
        showApiUrl={showApiUrl}
        apiUrl={apiUrl}
        defaultApiUrl={defaultApiUrl}
        onApiUrlChange={onApiUrlChange}
        apiUrlLabel={apiUrlLabel}
        apiUrlPlaceholder={apiUrlPlaceholder}
        {...formProps}
      />
    </AuthCard>
  )
}
