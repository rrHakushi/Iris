"use client"

import React from "react"
import { useTranslations } from "next-intl"
import { AuthCard, type AuthCardProps } from "../auth-card"
import { AuthFooterLink, type AuthFooterLinkProps } from "../auth-footer-link"
import { AuthHeader, type AuthHeaderProps } from "../auth-header"
import { RegisterForm, type RegisterFormProps } from "./register-form"

export interface RegisterCardProps extends Omit<AuthCardProps, "children"> {
  /** Whether new account registration is enabled. Defaults to `true`. */
  allowRegistration?: boolean
  /** Whether to render the footer section. Defaults to `true`. */
  showFooter?: boolean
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
  /** Destination URL for the sign-in link. Defaults to `"/eleuthia/auth/login"`. */
  loginHref?: string
  /** Optional custom heading title. Defaults to the localized registration title. */
  title?: string
  /** Optional custom heading description. Defaults to the localized registration description. */
  description?: string
  /** Optional badge text rendered above the heading. */
  badgeText?: string
  /** Heading title shown when `allowRegistration` is `false`. */
  disabledTitle?: string
  /** Description shown when `allowRegistration` is `false`. */
  disabledDescription?: string
  /** Additional props forwarded to the default {@link AuthHeader}. */
  headerProps?: Partial<AuthHeaderProps>
  /** Additional props forwarded to the default {@link AuthFooterLink}. */
  footerProps?: Partial<AuthFooterLinkProps>
  /** Additional props forwarded to {@link RegisterForm}. */
  formProps?: Omit<RegisterFormProps, "footer">
  /** Optional custom header element replacing the default {@link AuthHeader}. */
  header?: React.ReactNode
  /** Optional custom footer element replacing the default {@link AuthFooterLink}. */
  footer?: React.ReactNode
}

/**
 * Standalone Eleuthia registration card that can be embedded anywhere.
 */
export function RegisterCard({
  allowRegistration = true,
  showFooter = true,
  showApiUrl = false,
  apiUrl,
  defaultApiUrl,
  onApiUrlChange,
  apiUrlLabel,
  apiUrlPlaceholder,
  loginHref = "/eleuthia/auth/login",
  title,
  description,
  badgeText,
  disabledTitle = "Registration Disabled",
  disabledDescription = "Account creation is currently disabled by the server administrator.",
  headerProps,
  footerProps,
  formProps,
  header,
  footer,
  ...props
}: RegisterCardProps) {
  const t = useTranslations("auth.register")

  const resolvedFooter = !showFooter
    ? undefined
    : footer !== undefined
      ? footer
      : (
          <AuthFooterLink
            promptText={t("registeredProfile")}
            linkText={t("signIn")}
            href={loginHref}
            {...footerProps}
          />
        )

  return (
    <AuthCard {...props}>
      {allowRegistration ? (
        <>
          {header ?? (
            <AuthHeader
              title={title ?? t("createCredentials")}
              description={description ?? t("createIrisProfile")}
              badgeText={badgeText}
              {...headerProps}
            />
          )}
          <RegisterForm
            footer={resolvedFooter}
            showApiUrl={showApiUrl}
            apiUrl={apiUrl}
            defaultApiUrl={defaultApiUrl}
            onApiUrlChange={onApiUrlChange}
            apiUrlLabel={apiUrlLabel}
            apiUrlPlaceholder={apiUrlPlaceholder}
            {...formProps}
          />
        </>
      ) : (
        <div className="flex flex-col gap-5">
          {header ?? (
            <AuthHeader
              title={disabledTitle}
              description={disabledDescription}
              badgeText={badgeText}
              {...headerProps}
            />
          )}
          {resolvedFooter}
        </div>
      )}
    </AuthCard>
  )
}
