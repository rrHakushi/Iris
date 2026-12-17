"use client"

import React, { useState } from "react"
import {
  Button,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  toast,
} from "@NamelessLiberty/hephaestus"
import { IconKey, IconSparkles } from "@NamelessLiberty/hephaestus/icons"
import { AkaromiPasswordGenerator } from "./akaromi-password-generator"
import { useTranslations } from "next-intl"
export interface PassGeneratorDialogProps {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  onApplyPassword: (password: string) => void
}

export function PassGeneratorDialog({ isOpen, onOpenChange, onApplyPassword }: PassGeneratorDialogProps): React.JSX.Element {
  const t = useTranslations("akaromi.generator")
  const [generatedPassword, setGeneratedPassword] = useState("")

  const handleApply = () => {
    if (!generatedPassword) return
    onApplyPassword(generatedPassword)
    onOpenChange(false)
    toast.success("Password applied")
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent size="xl" className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-xl border border-(--border) bg-(--accent)/60 text-(--foreground)">
              <IconSparkles className="size-4" />
            </div>
            <DialogTitle>{t("title")}</DialogTitle>
          </div>
        </DialogHeader>

        <AkaromiPasswordGenerator showBatch={false} onChange={setGeneratedPassword} />

        <DialogFooter className="pt-2">
          <Button type="button" variant="outline" size="s" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" size="s" onClick={handleApply} disabled={!generatedPassword} startIcon={<IconKey />}>
            Use Password
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
