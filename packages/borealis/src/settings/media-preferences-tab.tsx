"use client"

import React, { useState, useEffect } from "react"
import { useTranslations } from "next-intl"
import { useUser } from "@NamelessLiberty/eleuthia/context/user-context"
import { elysia } from "@/lib/elysia"
import type { SettingsTabProps } from "@/components/navigation/settings-tabs/types"
import { type MediaTitleLanguage, getMediaPreferences } from "@NamelessLiberty/shared"
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Spinner, cn, toast } from "@NamelessLiberty/hephaestus"
import { IconCheck, IconRotate2, IconLanguage } from "@NamelessLiberty/hephaestus/icons"
export function MediaPreferencesSettingsTab({ setFooterContent }: SettingsTabProps): React.JSX.Element {
  const t = useTranslations("navigation.settings.customization.media")
  const { user, refetchUser } = useUser()

  const currentPref = getMediaPreferences(user?.customization).title || "primary"
  const [selectedTitle, setSelectedTitle] = useState<MediaTitleLanguage>(currentPref)
  const [savedTitle, setSavedTitle] = useState<MediaTitleLanguage>(currentPref)
  const [isSaving, setIsSaving] = useState(false)

  // Synchronize when user data loads
  useEffect(() => {
    if (user?.customization) {
      const pref = getMediaPreferences(user.customization).title || "primary"
      setSelectedTitle(pref)
      setSavedTitle(pref)
    }
  }, [user?.customization])

  const isDirty = selectedTitle !== savedTitle

  const handleReset = () => {
    setSelectedTitle(savedTitle)
  }

  const handleSave = async () => {
    if (!isDirty || isSaving) return
    setIsSaving(true)

    try {
      const existingCustomization = user?.customization || {}
      const existingPreferences = (existingCustomization as any).preferences || {}
      const existingMedia = existingPreferences.media || {}

      const updatedCustomization = {
        ...existingCustomization,
        preferences: {
          ...existingPreferences,
          media: {
            ...existingMedia,
            title: selectedTitle,
          },
        },
      }

      const { data, error } = await elysia.eleuthia.users.me.patch(
        {
          customization: updatedCustomization,
        },
        {
          fetch: { credentials: "include" },
        }
      )

      if (error || !data?.user) {
        const errorMsg = error && typeof error.value === "object" && error.value && "message" in error.value ? String((error.value as { message?: unknown }).message) : "Failed to update media preferences"
        throw new Error(errorMsg)
      }

      await refetchUser()
      setSavedTitle(selectedTitle)
      toast.success(t("updateSuccess"))
    } catch (error) {
      console.error("Failed to save media preferences:", error)
      toast.error(t("updateFailed"))
    } finally {
      setIsSaving(false)
    }
  }

  // Inject Save/Reset bar into modal footer
  useEffect(() => {
    setFooterContent?.(
      <div className="flex w-full items-center justify-between">
        <div className="flex items-center gap-2">
          {isDirty && (
            <Badge variant="warning" className="animate-pulse">
              {t("unsavedChanges")}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button type="button" variant="ghost" disabled={!isDirty || isSaving} onClick={handleReset}>
            <IconRotate2 data-icon="inline-start" className="size-3.5" />
            <span>{t("reset")}</span>
          </Button>

          <Button type="button" disabled={!isDirty || isSaving} onClick={handleSave}>
            {isSaving ? (
              <>
                <Spinner />
                <span>{t("saving")}</span>
              </>
            ) : (
              <>
                <IconCheck data-icon="inline-start" className="size-3.5" />
                <span>{t("saveChanges")}</span>
              </>
            )}
          </Button>
        </div>
      </div>
    )

    return () => {
      setFooterContent?.(null)
    }
  }, [isDirty, isSaving, selectedTitle, savedTitle, setFooterContent, t])

  const titleOptions: {
    value: MediaTitleLanguage
    label: string
    exampleAnime: string
  }[] = [
    {
      value: "primary",
      label: t("primaryTitle"),
      exampleAnime: "Attack on Titan",
    },
    {
      value: "secondary",
      label: t("secondaryTitle"),
      exampleAnime: "Shingeki no Kyojin",
    },
    {
      value: "native",
      label: t("nativeTitle"),
      exampleAnime: "進撃の巨人",
    },
  ]

  return (
    <div className="w-full flex-1 animate-in space-y-6 pb-6 duration-200 fade-in-50">
      {/* Title Language Selection Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <IconLanguage className="size-4.5 text-primary-vibrant" aria-hidden="true" />
            <CardTitle>{t("titleDisplayLanguage")}</CardTitle>
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-3">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {titleOptions.map((opt) => {
              const isSelected = selectedTitle === opt.value

              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setSelectedTitle(opt.value)}
                  className={cn(
                    "group relative flex flex-col items-start justify-between rounded-2xl border p-3.5 text-start transition-all duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                    isSelected ? "border-primary bg-primary-vibrant/10 shadow-xs shadow-primary/15" : "border-border/60 bg-(--accent)/20 hover:border-border hover:bg-(--accent)/40"
                  )}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="text-xs font-semibold text-foreground">{opt.label}</span>
                    <div className={cn("flex size-4.5 items-center justify-center rounded-full border transition-colors", isSelected ? "border-primary bg-primary-vibrant text-primary-vibrant-foreground" : "border-border/80 bg-background")}>
                      {isSelected && <IconCheck className="size-3" aria-hidden="true" />}
                    </div>
                  </div>

                  <div className="mt-3 w-full rounded-xl border border-border/40 bg-background/50 p-2">
                    <span className="block text-[9px] font-bold tracking-wider text-(--color-grey-vibrant) uppercase">{t("preview")}</span>
                    <span className="block truncate text-xs font-semibold text-foreground">{opt.exampleAnime}</span>
                  </div>
                </button>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
