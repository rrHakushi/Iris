"use client"

import React, { useState } from "react"
import { useTranslations } from "next-intl"
import { Dialog, DialogHeader, DialogTitle, DialogFooter } from "@workspace/ui/components/dialog"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Spinner } from "@workspace/ui/components/spinner"
import { IconKey, IconPlus } from "@tabler/icons-react"

export interface CreateApiKeyDialogProps {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  onCreate: (name: string) => Promise<boolean>
  isCreating: boolean
}

export function CreateApiKeyDialog({ isOpen, onOpenChange, onCreate, isCreating }: CreateApiKeyDialogProps): React.JSX.Element {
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
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) handleClose()
        else onOpenChange(true)
      }}
      className="sm:max-w-md"
    >
      <DialogHeader>
        <div className="flex items-center gap-2.5 text-primary">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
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
            <span className="text-muted-foreground">{name.length}/64</span>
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
            className="w-full rounded-xl text-xs"
            autoFocus
          />
          {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
        </div>

        <DialogFooter className="pt-2">
          <Button type="button" variant="ghost" onClick={handleClose} disabled={isCreating} className="rounded-xl">
            {t("cancel")}
          </Button>
          <Button type="submit" variant="default" disabled={isCreating || !name.trim()} className="min-w-[120px] gap-1.5 rounded-xl">
            {isCreating ? (
              <>
                <Spinner className="size-3.5" />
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
    </Dialog>
  )
}
