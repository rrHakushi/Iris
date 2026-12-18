"use client"

import React, { useState } from "react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { PassGeneratorDialog } from "@NamelessLiberty/akaromi"
import {
  Alert,
  AlertBody,
  AlertIcon,
  Button,
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  Input,
  InputGroupButton,
  PasswordInput,
  PasswordStrength,
  type PasswordStrengthRule,
  Spinner,
  cn,
} from "@NamelessLiberty/hephaestus"
import { IconArrowRight, IconCheck, IconSparkles } from "@NamelessLiberty/hephaestus/icons"
import { isReservedKeyword } from "@NamelessLiberty/shared"
import { elysia } from "@/lib/elysia"

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export interface RegisterFormProps {
  footer?: React.ReactNode
  className?: string
  /** Whether to show the Akaromi password generator button. Defaults to `true`. */
  showPasswordGenerator?: boolean
  /** Whether to show the password strength indicator. Defaults to `true`. */
  showPasswordStrength?: boolean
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
  /** Route to redirect to after registration, or `false` to disable automatic redirect. Defaults to `"/eleuthia/auth/login"`. */
  redirectTo?: string | false
  /** Optional callback fired upon successful registration. */
  onSuccess?: (result: { apiUrl: string }) => void
}

export function RegisterForm({
  footer,
  className,
  showPasswordGenerator = true,
  showPasswordStrength = true,
  showApiUrl = false,
  apiUrl: apiUrlProp,
  defaultApiUrl = "",
  onApiUrlChange,
  apiUrlLabel = "API URL",
  apiUrlPlaceholder = "https://iris.example.com/elysia",
  redirectTo = "/eleuthia/auth/login",
  onSuccess,
}: RegisterFormProps) {
  const t = useTranslations("auth.register")
  const router = useRouter()

  const [internalApiUrl, setInternalApiUrl] = useState(defaultApiUrl)
  const apiUrl = apiUrlProp !== undefined ? apiUrlProp : internalApiUrl
  const handleApiUrlChange = (nextUrl: string) => {
    if (apiUrlProp === undefined) {
      setInternalApiUrl(nextUrl)
    }
    onApiUrlChange?.(nextUrl)
  }

  const [username, setUsername] = useState("")
  const [email, setEmail] = useState("")
  const [emailTouched, setEmailTouched] = useState(false)
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [isPasswordActive, setIsPasswordActive] = useState(false)
  const [isGeneratorOpen, setIsGeneratorOpen] = useState(false)

  const [loading, setLoading] = useState(false)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const [fieldErrors, setFieldErrors] = useState<{
    username?: string
    email?: string
    password?: string
  }>({})

  const criteria = {
    length: password.length >= 12,
    maxLength: password.length > 0 && password.length <= 64,
    uppercase: /[A-Z]/.test(password),
    number: /(?:.*[0-9]){2}/.test(password),
    special: /[!@#$%^&*(),.?":{}|<>~'_\-+=/\\\[\]\x60]/.test(password),
  }

  const isPasswordValid = criteria.length && criteria.maxLength && criteria.uppercase && criteria.number && criteria.special

  const strengthScore = Object.values(criteria).filter(Boolean).length

  const strengthLabel =
    strengthScore >= 5
      ? t("passwordStrengthStrong")
      : strengthScore >= 4
        ? t("passwordStrengthGood")
        : strengthScore >= 3
          ? t("passwordStrengthFair")
          : t("passwordStrengthWeak")

  const strengthRules: PasswordStrengthRule[] = [
    { key: "length", label: t("passwordMinLen"), passed: criteria.length },
    { key: "maxLength", label: t("passwordMaxLen"), passed: criteria.maxLength },
    { key: "uppercase", label: t("passwordUpper"), passed: criteria.uppercase },
    { key: "number", label: t("passwordNumber"), passed: criteria.number },
    { key: "special", label: t("passwordSpecial"), passed: criteria.special },
  ]

  const handleUsernameChange = (val: string) => {
    const sanitized = val
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, "")
      .slice(0, 32)
    setUsername(sanitized)

    if (isReservedKeyword(sanitized)) {
      setFieldErrors((prev) => ({
        ...prev,
        username: t("usernameReserved", { username: sanitized }),
      }))
    } else if (sanitized.length > 0 && sanitized.length < 3) {
      setFieldErrors((prev) => ({
        ...prev,
        username: t("usernameMinLen"),
      }))
    } else {
      setFieldErrors((prev) => ({ ...prev, username: undefined }))
    }
  }

  const validateEmailValue = (val: string): string | undefined => {
    const trimmed = val.trim()
    if (!trimmed) return undefined
    return EMAIL_REGEX.test(trimmed) ? undefined : t("invalidEmailFormat")
  }

  const handleEmailChange = (val: string) => {
    setEmail(val)
    if (emailTouched || fieldErrors.email) {
      setFieldErrors((prev) => ({ ...prev, email: validateEmailValue(val) }))
    }
  }

  const handleEmailBlur = () => {
    setEmailTouched(true)
    setFieldErrors((prev) => ({ ...prev, email: validateEmailValue(email) }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSuccessMessage(null)

    const trimmedEmail = email.trim()
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setEmailTouched(true)
      setFieldErrors((prev) => ({ ...prev, email: t("invalidEmailFormat") }))
      return
    }

    const cleanUsername = username.trim().toLowerCase()
    if (isReservedKeyword(cleanUsername)) {
      setFieldErrors((prev) => ({
        ...prev,
        username: t("usernameReserved", { username: cleanUsername }),
      }))
      return
    }

    if (!isPasswordValid) {
      setFieldErrors((prev) => ({ ...prev, password: t("resolveIssues") }))
      return
    }

    setLoading(true)

    try {
      const payload = {
        username: cleanUsername,
        email: trimmedEmail.toLowerCase(),
        password,
      }

      const { data, error } = await elysia.eleuthia.auth.register.post(payload)

      if (error || !data) {
        const message = typeof error?.value === "object" && error?.value && "message" in error.value ? String((error.value as { message: unknown }).message) : t("registrationFailed")

        const lowerMsg = message.toLowerCase()
        const newErrors: typeof fieldErrors = {}

        if (lowerMsg.includes("both username and email")) {
          newErrors.username = t("usernameTaken")
          newErrors.email = t("emailTaken")
        } else if (lowerMsg.includes("email already exists") || (lowerMsg.includes("email") && lowerMsg.includes("exist"))) {
          newErrors.email = t("emailTaken")
        } else if (lowerMsg.includes("username is already taken") || (lowerMsg.includes("username") && lowerMsg.includes("exist"))) {
          newErrors.username = t("usernameTaken")
        } else if (lowerMsg.includes("reserved")) {
          newErrors.username = t("usernameReserved", {
            username: cleanUsername,
          })
        } else if (lowerMsg.includes("password")) {
          newErrors.password = message
        } else {
          newErrors.username = message
        }

        setFieldErrors(newErrors)
        setLoading(false)
        return
      }

      setFieldErrors({})
      setSuccessMessage(t("successRedirect"))
      setUsername("")
      setEmail("")
      setEmailTouched(false)
      setPassword("")
      onSuccess?.({ apiUrl })

      if (redirectTo) {
        setTimeout(() => {
          router.push(redirectTo)
        }, 1500)
      } else {
        setLoading(false)
      }
    } catch (err: any) {
      setFieldErrors({ username: err.message || t("registrationFailed") })
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className={cn("flex flex-col justify-center", className)}>
      <FieldGroup className="gap-3.5">
        {successMessage && (
          <Alert className="items-center border-(--color-positive-vibrant)/40 bg-(--color-positive-vibrant)/10 text-(--color-positive-vibrant)">
            <AlertIcon appearance="plain">
              <IconCheck className="size-4" />
            </AlertIcon>
            <AlertBody className="font-medium">{successMessage}</AlertBody>
          </Alert>
        )}

        {/* Optional API URL Field */}
        {showApiUrl && (
          <Field>
            <FieldLabel htmlFor="register-api-url">{apiUrlLabel}</FieldLabel>
            <Input
              id="register-api-url"
              type="url"
              disabled={loading}
              value={apiUrl}
              onChange={(e) => handleApiUrlChange(e.target.value)}
              placeholder={apiUrlPlaceholder}
              autoComplete="url"
            />
          </Field>
        )}

        {/* Username Field */}
        <Field invalid={Boolean(fieldErrors.username)}>
          <div className="flex items-center justify-between gap-2">
            <FieldLabel htmlFor="username">{t("username")}</FieldLabel>
            {fieldErrors.username && <FieldError>{fieldErrors.username}</FieldError>}
          </div>
          <Input
            id="username"
            type="text"
            required
            disabled={loading}
            invalid={fieldErrors.username ? true : undefined}
            value={username}
            onChange={(e) => handleUsernameChange(e.target.value)}
            placeholder={t("usernamePlaceholder")}
            autoComplete="username"
          />
        </Field>

        {/* Email Field */}
        <Field invalid={Boolean(fieldErrors.email)}>
          <div className="flex items-center justify-between gap-2">
            <FieldLabel htmlFor="email">{t("email")}</FieldLabel>
            {fieldErrors.email && <FieldError>{fieldErrors.email}</FieldError>}
          </div>
          <Input
            id="email"
            type="email"
            required
            disabled={loading}
            invalid={fieldErrors.email ? true : undefined}
            value={email}
            onChange={(e) => handleEmailChange(e.target.value)}
            onBlur={handleEmailBlur}
            placeholder={t("emailPlaceholder")}
            autoComplete="email"
          />
        </Field>

        {/* Password Field */}
        <Field invalid={Boolean(fieldErrors.password)}>
          <div className="flex items-center justify-between gap-2">
            <FieldLabel htmlFor="password">{t("password")}</FieldLabel>
            {fieldErrors.password && <FieldError>{fieldErrors.password}</FieldError>}
          </div>
          <PasswordInput
            id="password"
            required
            disabled={loading}
            invalid={fieldErrors.password ? true : undefined}
            revealed={showPassword}
            onRevealedChange={setShowPassword}
            value={password}
            maxLength={64}
            onChange={(e) => {
              setPassword(e.target.value)
              if (fieldErrors.password) {
                setFieldErrors((prev) => ({ ...prev, password: undefined }))
              }
            }}
            onFocus={() => setIsPasswordActive(true)}
            onBlur={() => setIsPasswordActive(false)}
            placeholder={t("passwordPlaceholder")}
            autoComplete="new-password"
            endAdornment={
              showPasswordGenerator ? (
                <InputGroupButton
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  disabled={loading}
                  onClick={() => setIsGeneratorOpen(true)}
                  aria-label={t("generatePassword")}
                >
                  <IconSparkles className="size-3.5" />
                </InputGroupButton>
              ) : undefined
            }
          />

          {showPasswordStrength && (isPasswordActive || password.length > 0) && (
            <PasswordStrength
              title={t("passwordStrengthLabel")}
              strengthLabel={strengthLabel}
              score={strengthScore}
              maxScore={5}
              rules={strengthRules}
            />
          )}
        </Field>

        <Button
          type="submit"
          disabled={loading || !isPasswordValid || Boolean(fieldErrors.username) || Boolean(fieldErrors.email)}
          fullWidth
          className="mt-1"
        >
          {loading ? (
            <>
              <Spinner size="s" />
              <span>{t("creatingAccount")}</span>
            </>
          ) : !isPasswordValid && password.length > 0 ? (
            <span>{t("resolveIssues")}</span>
          ) : (
            <>
              <span>{t("createAccount")}</span>
              <IconArrowRight className="size-4" />
            </>
          )}
        </Button>

        {footer}
      </FieldGroup>

      {showPasswordGenerator && (
        <PassGeneratorDialog
          isOpen={isGeneratorOpen}
          onOpenChange={setIsGeneratorOpen}
          onApplyPassword={(generated) => {
            setPassword(generated)
            setShowPassword(true)
            setIsPasswordActive(true)
            if (fieldErrors.password) {
              setFieldErrors((prev) => ({ ...prev, password: undefined }))
            }
          }}
        />
      )}
    </form>
  )
}
