"use client"

import React, { useId, useState } from "react"
import {
  Alert,
  AlertBody,
  AlertIcon,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Field,
  FieldLabel,
  PasswordInput,
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
  Spinner,
  Text,
  cn,
  toast,
} from "@NamelessLiberty/hephaestus"
import type {
  DialogEffect,
  DialogSize,
  PopoverAlign,
  PopoverSide,
  PopoverTriggerProps,
} from "@NamelessLiberty/hephaestus"
import { IconAlertCircle, IconLock } from "@NamelessLiberty/hephaestus/icons"
import { useEncryption } from "@NamelessLiberty/akaromi/context/encryption-context"
import { useTranslations } from "next-intl"
const DEFAULT_TITLE = "Unlock Encryption Vault"
const DEFAULT_DESCRIPTION =
  "Enter your account password to decrypt your zero-knowledge encryption keys."

export interface UnlockVaultProps {
  /** Called after the vault is successfully unlocked. */
  onSuccess?: () => void
  /** When provided, renders a Cancel button that invokes this callback. */
  onCancel?: () => void
  /** Heading text when `showHeader` is true. */
  title?: string
  /** Supporting description when `showHeader` is true. */
  description?: string
  /** Whether to render the inline icon/title/description header. Defaults to `true`. */
  showHeader?: boolean
  /** Whether to autofocus the password input on mount. Defaults to `true`. */
  autoFocus?: boolean
  /** Optional class name applied to the `<form>` element. */
  className?: string
}

/**
 * Pure vault unlock form backed by `@NamelessLiberty/akaromi/context/encryption-context` and Hephaestus primitives.
 */
export function UnlockVault({
  onSuccess,
  onCancel,
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
  showHeader = true,
  autoFocus = true,
  className,
}: UnlockVaultProps): React.JSX.Element {
  const t = useTranslations("akaromi.unlock")
  const { unlockVault, isLoading } = useEncryption()
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const inputId = useId()

  const isBusy = submitting || isLoading

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!password.trim() || isBusy) return

    setSubmitting(true)
    setError(null)

    try {
      const res = await unlockVault(password)
      if (res.success) {
        toast.success("Encryption vault unlocked")
        setPassword("")
        setError(null)
        onSuccess?.()
      } else {
        setError(res.error || "Incorrect account password. Please try again.")
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to unlock encryption vault")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className={cn("space-y-4", className)}>
      {showHeader && (
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-(--border) bg-(--accent)/50 text-(--color-primary-vibrant)">
            <IconLock className="size-4.5" />
          </div>
          <div className="min-w-0">
            <Text as="div" size="m" weight="bold">
              {title}
            </Text>
            <Text size="xs" variant="dim">
              {description}
            </Text>
          </div>
        </div>
      )}

      {error && (
        <Alert priority="ultra">
          <AlertIcon>
            <IconAlertCircle />
          </AlertIcon>
          <AlertBody>
            <Text size="xs">{error}</Text>
          </AlertBody>
        </Alert>
      )}

      <Field>
        <FieldLabel htmlFor={inputId}>{t("accountPassword")}</FieldLabel>
        <PasswordInput
          id={inputId}
          placeholder={t("enterPassword")}
          value={password}
          onChange={(e) => {
            setPassword(e.target.value)
            if (error) setError(null)
          }}
          suppressHydrationWarning
          autoFocus={autoFocus}
          disabled={isBusy}
        />
      </Field>

      <div className="flex items-center justify-end gap-2 pt-1">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isBusy}
          >
            Cancel
          </Button>
        )}
        <Button
          type="submit"
          disabled={isBusy || !password.trim()}
          startIcon={isBusy ? <Spinner size="xs" /> : undefined}
        >
          Unlock Vault
        </Button>
      </div>
    </form>
  )
}

export interface UnlockVaultDialogProps {
  /** Controlled open state. */
  open?: boolean
  /** Alias for `open`. */
  isOpen?: boolean
  /** Callback fired whenever the open state changes. */
  onOpenChange?: (open: boolean) => void
  /** Callback fired when the dialog closes. */
  onClose?: () => void
  /** Called after the vault is successfully unlocked. */
  onSuccess?: () => void
  /** Dialog heading text. */
  title?: string
  /** Dialog supporting description. */
  description?: string
  /** Dialog size preset. */
  size?: DialogSize
  /** Dialog surface effect. */
  effect?: DialogEffect
}

/**
 * Modal dialog wrapper around {@link UnlockVault}.
 */
export function UnlockVaultDialog({
  open: openProp,
  isOpen,
  onOpenChange,
  onClose,
  onSuccess,
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
  size,
  effect,
}: UnlockVaultDialogProps): React.JSX.Element {
  const open = openProp ?? isOpen ?? false

  const handleOpenChange = (nextOpen: boolean) => {
    onOpenChange?.(nextOpen)
    if (!nextOpen) {
      onClose?.()
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent size={size} effect={effect}>
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-(--border) bg-(--accent)/50 text-(--color-primary-vibrant)">
              <IconLock className="size-4.5" />
            </div>
            <div className="min-w-0">
              <DialogTitle>{title}</DialogTitle>
              <DialogDescription>{description}</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <UnlockVault
          showHeader={false}
          onCancel={() => handleOpenChange(false)}
          onSuccess={() => {
            onSuccess?.()
            handleOpenChange(false)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

export interface UnlockVaultPopoverProps {
  /** Controlled open state. */
  open?: boolean
  /** Initial uncontrolled open state. */
  defaultOpen?: boolean
  /** Callback fired whenever the open state changes. */
  onOpenChange?: (open: boolean) => void
  /** Called after the vault is successfully unlocked. */
  onSuccess?: () => void
  /** Custom trigger subtree (should include a {@link PopoverTrigger}). */
  trigger?: React.ReactNode
  /** Props forwarded to the default {@link PopoverTrigger} when `trigger` is omitted. */
  triggerProps?: PopoverTriggerProps
  /** Popover heading text. */
  title?: string
  /** Popover supporting description. */
  description?: string
  /** Whether to render the popover header. Defaults to `false`. */
  showHeader?: boolean
  /** Preferred side relative to the trigger. */
  side?: PopoverSide
  /** Alignment along the perpendicular axis. */
  align?: PopoverAlign
  /** Distance in pixels between trigger and popover content. */
  offset?: number
  /** Optional class name applied to {@link PopoverContent}. */
  contentClassName?: string
}

/**
 * Floating popover wrapper around {@link UnlockVault}.
 */
export function UnlockVaultPopover({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  onSuccess,
  trigger,
  triggerProps,
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
  showHeader = false,
  side,
  align,
  offset,
  contentClassName,
}: UnlockVaultPopoverProps): React.JSX.Element {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen)
  const isControlled = openProp !== undefined
  const open = isControlled ? openProp : uncontrolledOpen

  const handleOpenChange = (nextOpen: boolean) => {
    if (!isControlled) {
      setUncontrolledOpen(nextOpen)
    }
    onOpenChange?.(nextOpen)
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      {trigger ?? (
        <PopoverTrigger variant="outline" startIcon={<IconLock />} {...triggerProps}>
          {triggerProps?.children ?? "Unlock Vault"}
        </PopoverTrigger>
      )}

      <PopoverContent
        side={side}
        align={align}
        offset={offset}
        className={cn("w-80", contentClassName)}
      >
        {showHeader && (
          <PopoverHeader>
            <div className="flex items-center gap-2.5">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-(--border) bg-(--accent)/50 text-(--color-primary-vibrant)">
                <IconLock className="size-4" />
              </div>
              <div className="min-w-0">
                <PopoverTitle className="text-sm">{title}</PopoverTitle>
                <PopoverDescription>{description}</PopoverDescription>
              </div>
            </div>
          </PopoverHeader>
        )}

        <UnlockVault
          showHeader={false}
          onCancel={() => handleOpenChange(false)}
          onSuccess={() => {
            onSuccess?.()
            handleOpenChange(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}
