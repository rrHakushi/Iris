"use client"

import React, { useState } from "react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import { Badge } from "@NamelessLiberty/hephaestus"
import { Button } from "@NamelessLiberty/hephaestus"
import { Input } from "@NamelessLiberty/hephaestus"
import { IconCheck, IconX, IconLock, IconSend, IconArrowRight, IconSquare, IconSquareCheck } from "@NamelessLiberty/hephaestus/icons"
import { cn } from "@NamelessLiberty/hephaestus"
import type { NotificationItem, NotificationPriority } from "@NamelessLiberty/eleuthia/context/notification-context"

export interface IrisNotificationToastProps {
  toastId: string | number
  item: NotificationItem
  onSubmitAction: (id: string, action: string, payload?: Record<string, unknown>) => Promise<boolean>
  onOpenModal: () => void
  onDismiss: () => void
}

export function IrisNotificationToast({ toastId, item, onSubmitAction, onOpenModal, onDismiss }: IrisNotificationToastProps): React.JSX.Element {
  const t = useTranslations("navigation.notifications")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [resolvedStatus, setResolvedStatus] = useState<string | null>(null)

  // Form states for inputs/selects in toast
  const [selectedSingle, setSelectedSingle] = useState<string>("")
  const [selectedMulti, setSelectedMulti] = useState<string[]>([])
  const [inputValues, setInputValues] = useState<Record<string, string>>({})

  const isMulti = Boolean(item.content?.actionSelect?.isMultiSelect)

  const getAppLabel = (appVal: string) => {
    if (appVal.toLowerCase() === "system") return t("appSystem")
    return appVal
  }

  const getPriorityBadge = (priority: NotificationPriority) => {
    switch (priority) {
      case "URGENT":
        return (
          <Badge variant="destructive" className="h-4 px-1.5 py-0 font-bold text-[10px]">
            {t("urgent")}
          </Badge>
        )
      case "HIGH":
        return (
          <Badge variant="outline" className="h-4 border-primary/50 px-1.5 py-0 font-semibold bg-primary-vibrant/10 text-[10px] text-primary-vibrant">
            {t("high")}
          </Badge>
        )
      case "NORMAL":
        return (
          <Badge variant="secondary" className="h-4 bg-secondary/80 px-1.5 py-0 font-medium text-secondary-foreground border border-border/40 text-[10px]">
            {t("normal")}
          </Badge>
        )
      case "LOW":
      default:
        return (
          <Badge variant="outline" className="h-4 px-1.5 py-0 font-normal border-border/50 bg-accent/30 text-[10px] text-grey-vibrant">
            {t("low")}
          </Badge>
        )
    }
  }

  const handleConfirmAction = async (action: "CONFIRM" | "REJECT" | "BLOCK") => {
    setIsSubmitting(true)
    const success = await onSubmitAction(item.id, action)
    setIsSubmitting(false)
    if (success) {
      setResolvedStatus(action === "CONFIRM" ? t("approved") : action === "BLOCK" ? "Blocked" : t("denied"))
      setTimeout(onDismiss, 1200)
    }
  }

  const handleSingleSelect = async (value: string) => {
    setSelectedSingle(value)
    setIsSubmitting(true)
    const success = await onSubmitAction(item.id, "SUBMIT", {
      selection: value,
    })
    setIsSubmitting(false)
    if (success) {
      setResolvedStatus(t("submitted"))
      setTimeout(onDismiss, 1200)
    }
  }

  const handleMultiSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (selectedMulti.length === 0) return
    setIsSubmitting(true)
    const success = await onSubmitAction(item.id, "SUBMIT", {
      selection: selectedMulti,
    })
    setIsSubmitting(false)
    if (success) {
      setResolvedStatus(t("submitted"))
      setTimeout(onDismiss, 1200)
    }
  }

  const handleInputSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    const success = await onSubmitAction(item.id, "SUBMIT", inputValues)
    setIsSubmitting(false)
    if (success) {
      setResolvedStatus(t("submitted"))
      setTimeout(onDismiss, 1200)
    }
  }

  return (
    <div className="gap-2 flex w-full flex-col">
      {/* 1. Header: Meta Badges */}
      <div className="gap-1.5 flex flex-wrap items-center">
        <Badge variant="outline" className="px-2 py-0.5 font-semibold rounded-lg bg-background/80 text-[10px]">
          {getAppLabel(item.app)}
        </Badge>
        <Badge variant="secondary" className="px-1.5 py-0.5 rounded-lg text-[10px] text-grey-vibrant">
          {item.category}
        </Badge>
        {getPriorityBadge(item.priority)}
      </div>

      {/* 2. Decrypted Content or Locked Banner */}
      {item.isDecrypted && item.content ? (
        <div className="space-y-1">
          <h4 className="text-xs leading-snug font-bold text-foreground">{item.content.title}</h4>
          <p className="text-xs leading-relaxed line-clamp-3 text-grey-vibrant">{item.content.body}</p>
        </div>
      ) : (
        <div className="space-y-1.5 py-1">
          <div className="gap-1.5 text-xs font-semibold flex items-center text-foreground">
            <IconLock className="size-3.5 text-grey-vibrant" />
            <span>{t("lockedBannerTitle")}</span>
          </div>
          <p className="text-xs text-grey-vibrant">{t("unlockToastDesc")}</p>
        </div>
      )}

      {/* 3. Action Area */}
      {resolvedStatus ? (
        <div className="gap-1.5 pt-1 flex items-center">
          <Badge variant="primary" className="gap-1 rounded-xl px-2.5 py-1 text-xs font-semibold">
            <IconCheck className="size-3.5" />
            {resolvedStatus}
          </Badge>
        </div>
      ) : item.isDecrypted && item.content ? (
        <div className="pt-1">
          {/* A. ACTION_CONFIRM in Toast */}
          {item.type === "ACTION_CONFIRM" && (
            <div className="gap-2 flex items-center">
              <Button
                size="s"
                variant={(item.content.actionConfirm?.confirmVariant === "default" ? "primary" : item.content.actionConfirm?.confirmVariant) || "primary"}
                disabled={isSubmitting}
                onClick={() => handleConfirmAction("CONFIRM")}
                className="h-7.5 rounded-xl px-3 text-xs cursor-pointer"
              >
                <IconCheck className="mr-1 size-3.5" />
                {item.content.actionConfirm?.confirmLabel || t("confirm")}
              </Button>
              <Button
                size="s"
                variant={(item.content.actionConfirm?.rejectVariant === "default" ? "primary" : item.content.actionConfirm?.rejectVariant) || "outline"}
                disabled={isSubmitting}
                onClick={() => handleConfirmAction("REJECT")}
                className="h-7.5 rounded-xl px-3 text-xs cursor-pointer"
              >
                <IconX className="mr-1 size-3.5" />
                {item.content.actionConfirm?.rejectLabel || t("reject")}
              </Button>
              {(item.actionHandler === "friends.request" || item.category === "friends") && (
                <Button size="s" variant="destructive" disabled={isSubmitting} onClick={() => handleConfirmAction("BLOCK")} className="h-7.5 rounded-xl px-2.5 text-xs cursor-pointer">
                  <IconX className="mr-1 size-3.5" />
                  Block
                </Button>
              )}
              <Button
                size="s"
                variant="ghost"
                onClick={() => {
                  onDismiss()
                  onOpenModal()
                }}
                className="h-7.5 rounded-xl px-2 text-xs ml-auto cursor-pointer text-grey-vibrant hover:text-foreground"
              >
                {t("details")}
              </Button>
            </div>
          )}

          {/* B. ACTION_SELECT in Toast */}
          {item.type === "ACTION_SELECT" && item.content.actionSelect && (
            <div className="space-y-2">
              {isMulti ? (
                <form onSubmit={handleMultiSubmit} className="space-y-2">
                  <div className="no-scrollbar max-h-36 gap-1.5 sm:grid-cols-2 grid grid-cols-1 overflow-y-auto">
                    {item.content.actionSelect.options.map((opt) => {
                      const isChecked = selectedMulti.includes(opt.value)
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            setSelectedMulti((prev) => (prev.includes(opt.value) ? prev.filter((v) => v !== opt.value) : [...prev, opt.value]))
                          }}
                          className={cn(
                            "gap-1.5 p-1.5 text-xs flex cursor-pointer items-center rounded-lg border text-left transition-colors",
                            isChecked ? "border-primary/40 font-semibold bg-primary-vibrant/15 text-primary-vibrant" : "border-border/70 bg-background/70 text-foreground hover:border-border"
                          )}
                        >
                          {isChecked ? <IconSquareCheck className="size-3.5 shrink-0 text-primary-vibrant" /> : <IconSquare className="size-3.5 shrink-0 text-grey-vibrant/40" />}
                          <span className="truncate">{opt.label}</span>
                        </button>
                      )
                    })}
                  </div>
                  <div className="gap-2 flex items-center">
                    <Button type="submit" size="s" disabled={isSubmitting || selectedMulti.length === 0} className="h-7.5 rounded-xl px-3 text-xs cursor-pointer">
                      <IconCheck className="mr-1 size-3.5" />
                      {t("submitSelected", { count: selectedMulti.length })}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="s"
                      onClick={() => {
                        onDismiss()
                        onOpenModal()
                      }}
                      className="h-7.5 rounded-xl px-2 text-xs ml-auto cursor-pointer text-grey-vibrant hover:text-foreground"
                    >
                      {t("details")}
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="space-y-1.5">
                  <div className="gap-1.5 flex flex-wrap items-center">
                    {item.content.actionSelect.options.map((opt) => (
                      <Button
                        key={opt.value}
                        size="s"
                        variant={selectedSingle === opt.value ? "primary" : "outline"}
                        disabled={isSubmitting}
                        onClick={() => handleSingleSelect(opt.value)}
                        className="h-7 rounded-xl px-2.5 text-xs cursor-pointer"
                      >
                        {opt.label}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* C. ACTION_INPUT in Toast */}
          {item.type === "ACTION_INPUT" && item.content.actionInputs && (
            <form onSubmit={handleInputSubmit} className="space-y-2">
              <div className="space-y-1.5">
                {item.content.actionInputs.slice(0, 2).map((inp) => (
                  <Input
                    key={inp.id}
                    type={inp.type || "text"}
                    placeholder={inp.placeholder || inp.label}
                    required={inp.required}
                    value={inputValues[inp.id] || ""}
                    onChange={(e) =>
                      setInputValues((prev) => ({
                        ...prev,
                        [inp.id]: e.target.value,
                      }))
                    }
                    className="h-7 rounded-xl text-xs bg-background/80"
                  />
                ))}
              </div>
              <div className="gap-2 flex items-center">
                <Button type="submit" size="s" disabled={isSubmitting} className="h-7.5 rounded-xl px-3 text-xs cursor-pointer">
                  <IconSend className="mr-1 size-3.5" />
                  {t("submit")}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="s"
                  onClick={() => {
                    onDismiss()
                    onOpenModal()
                  }}
                  className="h-7.5 rounded-xl px-2 text-xs ml-auto cursor-pointer text-grey-vibrant hover:text-foreground"
                >
                  {t("details")}
                </Button>
              </div>
            </form>
          )}

          {/* D. INFO in Toast */}
          {item.type === "INFO" && (
            <div className="gap-2 flex items-center">
              {item.content.link ? (
                item.content.link.startsWith("/") ? (
                  <Link href={item.content.link} onClick={onDismiss} className="gap-1 text-xs font-semibold inline-flex items-center text-primary-vibrant hover:underline">
                    <span>{t("openReference")}</span>
                    <IconArrowRight className="size-3.5" />
                  </Link>
                ) : (
                  <a href={item.content.link} target="_blank" rel="noopener noreferrer" onClick={onDismiss} className="gap-1 text-xs font-semibold inline-flex items-center text-primary-vibrant hover:underline">
                    <span>{t("openReference")}</span>
                    <IconArrowRight className="size-3.5" />
                  </a>
                )
              ) : null}
              <Button
                variant="outline"
                size="s"
                onClick={() => {
                  onDismiss()
                  onOpenModal()
                }}
                className="h-7 rounded-xl px-2.5 text-xs ml-auto cursor-pointer"
              >
                {t("view")}
              </Button>
            </div>
          )}
        </div>
      ) : (
        /* Encrypted state action button */
        <div className="pt-1 flex items-center justify-end">
          <Button
            size="s"
            onClick={() => {
              onDismiss()
              onOpenModal()
            }}
            className="h-7.5 rounded-xl px-3 text-xs cursor-pointer"
          >
            {t("unlockAndView")}
          </Button>
        </div>
      )}
    </div>
  )
}
