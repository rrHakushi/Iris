"use client"

import React, { useState } from "react"
import { useTranslations } from "next-intl"
import { Button, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, Input, Spinner } from "@NamelessLiberty/hephaestus"
import { IconKey, IconPlus } from "@NamelessLiberty/hephaestus/icons"

export interface CreateApiKeyDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreate: (name: string) => Promise<boolean>
  isCreating: boolean
}

export function CreateApiKeyDialog({ open, onOpenChange, onCreate, isCreating }: CreateApiKeyDialogProps): React.JSX.Element {
  const t = useTranslations("navigation.settings.account.apiKeys")
  const [name, setName] = useState("")
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const cleanName = name.trim()
    if (!cleanName) {
      setError(t("nameRequiredError"))
      return
    }
    if (cleanName.length > 64) {
      setError(t("nameMaxLengthError"))
      return
    }

    setError(null)
    const success = await onCreate(cleanName)
    if (success) {
      setName("")
    }
  }

  const handleClose = () => {
    if (isCreating) return
    setError(null)
    setName("")
    onOpenChange(false)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) handleClose()
        else onOpenChange(true)
      }}
    >
      <DialogContent>
        <DialogHeader>
          <div className="flex items-center gap-2.5 text-primary-vibrant">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary-vibrant/10 text-primary-vibrant">
              <IconKey className="size-4.5" />
            </div>
            <DialogTitle>{t("createTitle")}</DialogTitle>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-1">
          {/* Name Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="apiKeyName" className="font-semibold text-foreground">
                {t("keyNameLabel")}
              </label>
              <span className="text-(--color-grey-vibrant)">{name.length}/64</span>
            </div>
            <Input
              id="apiKeyName"
              type="text"
              placeholder={t("keyNamePlaceholder")}
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                if (error) setError(null)
              }}
              maxLength={64}
              disabled={isCreating}
              autoFocus
            />
            {error && <p className="mt-1 text-xs text-negative-vibrant">{error}</p>}
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="ghost" onClick={handleClose} disabled={isCreating}>
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={isCreating || !name.trim()}>
              {isCreating ? (
                <>
                  <Spinner />
                  <span>{t("creating")}</span>
                </>
              ) : (
                <>
                  <IconPlus className="size-4" />
                  <span>{t("createKey")}</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
