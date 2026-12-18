"use client"

import React, { useMemo, useState } from "react"
import Link from "next/link"
import { IconPhotoOff, IconWorld } from "@NamelessLiberty/hephaestus/icons"
import { Badge } from "@NamelessLiberty/hephaestus"
import { cn } from "@NamelessLiberty/hephaestus"
import { BorealisCard, BorealisCardGroup } from "@NamelessLiberty/borealis"
import type { CharacterItem } from "../media-types"
import { useTranslations } from "next-intl"

interface CharactersTabProps {
  characters: CharacterItem[]
}

export function CharactersTab({ characters }: CharactersTabProps) {
  const t = useTranslations("borealis.mediaTabs")
  // Detect available languages
  const availableLanguages = useMemo(() => {
    const langs = new Set<string>()
    for (const c of characters) {
      if (c.actor?.language) {
        langs.add(c.actor.language)
      }
    }
    const list = Array.from(langs).sort()
    // Prioritize Japanese, English, Korean
    const ordered = []
    if (list.includes("Japanese")) ordered.push("Japanese")
    if (list.includes("English")) ordered.push("English")
    for (const l of list) {
      if (l !== "Japanese" && l !== "English") ordered.push(l)
    }
    return ordered
  }, [characters])

  const [selectedLanguage, setSelectedLanguage] = useState<string>(() => {
    return availableLanguages.includes("Japanese") ? "Japanese" : availableLanguages[0] || "All"
  })

  // Group characters by characterId so multiple VAs can be resolved
  const uniqueCharacters = useMemo(() => {
    const map = new Map<
      number,
      {
        characterId: number
        namePrimary: string
        nameNative: string | null
        image: string | null
        role: string
        order: number | null
        description?: string | null
        gender?: string | null
        age?: string | null
        actorsByLang: Map<string, CharacterItem["actor"]>
        defaultActor: CharacterItem["actor"]
      }
    >()

    for (const item of characters) {
      let existing = map.get(item.characterId)
      if (!existing) {
        existing = {
          characterId: item.characterId,
          namePrimary: item.namePrimary,
          nameNative: item.nameNative,
          image: item.image,
          role: item.role,
          order: item.order,
          description: item.description,
          gender: item.gender,
          age: item.age,
          actorsByLang: new Map(),
          defaultActor: item.actor,
        }
        map.set(item.characterId, existing)
      }

      if (item.actor?.language) {
        existing.actorsByLang.set(item.actor.language, item.actor)
      } else if (item.actor) {
        existing.actorsByLang.set("Unknown", item.actor)
      }
    }

    const array = Array.from(map.values())
    array.sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
    return array
  }, [characters])

  // Split characters by role: MAIN, SUPPORTING, BACKGROUND, and any other
  const groupedCharacters = useMemo(() => {
    const main = uniqueCharacters.filter((c) => c.role.toUpperCase() === "MAIN")
    const supporting = uniqueCharacters.filter((c) => c.role.toUpperCase() === "SUPPORTING")
    const background = uniqueCharacters.filter((c) => c.role.toUpperCase() === "BACKGROUND")
    const other = uniqueCharacters.filter((c) => {
      const r = c.role.toUpperCase()
      return r !== "MAIN" && r !== "SUPPORTING" && r !== "BACKGROUND"
    })

    const groups: Array<{
      key: string
      title: string
      items: typeof uniqueCharacters
    }> = []

    if (main.length > 0) {
      groups.push({ key: "MAIN", title: t("mainCharacters"), items: main })
    }
    if (supporting.length > 0) {
      groups.push({
        key: "SUPPORTING",
        title: t("supportingCharacters"),
        items: supporting,
      })
    }
    if (background.length > 0) {
      groups.push({
        key: "BACKGROUND",
        title: t("backgroundCharacters"),
        items: background,
      })
    }
    if (other.length > 0) {
      groups.push({
        key: "OTHER",
        title: "Other Characters",
        items: other,
      })
    }

    return groups
  }, [uniqueCharacters])

  return (
    <div className="gap-6 flex flex-col">
      {/* Voice Language Filter */}
      {availableLanguages.length > 0 && (
        <div className="gap-1.5 flex flex-wrap items-center">
          <div className="me-1 gap-1 text-xs flex items-center text-grey-vibrant">
            <IconWorld className="size-3.5" aria-hidden="true" />
            <span>{t("voiceLabel")}</span>
          </div>
          {availableLanguages.map((lang) => {
            const isActive = selectedLanguage === lang
            return (
              <button
                key={lang}
                type="button"
                onClick={() => setSelectedLanguage(lang)}
                className={`rounded-xl px-2.5 py-1 text-xs font-medium outline-none select-none ${isActive ? "text-primary-vibrant-foreground shadow-xs bg-primary-vibrant" : "bg-accent text-grey-vibrant hover:bg-accent/80 hover:text-foreground"}`}
              >
                {lang}
              </button>
            )
          })}
        </div>
      )}

      {/* Characters Sections split by Role */}
      {groupedCharacters.length === 0 ? (
        <div className="rounded-2xl p-8 text-sm border border-dashed border-border/60 text-center text-grey-vibrant">{t("noCharacters")}</div>
      ) : (
        <div className="gap-8 flex flex-col">
          {groupedCharacters.map((group) => (
            <BorealisCardGroup key={group.key} title={group.title} rowCount={1} dragFree expandable variant="none">
              {group.items.map((char) => {
                const currentActor = char.actorsByLang.get(selectedLanguage) ?? (selectedLanguage === "All" ? char.defaultActor : null)

                return (
                  <BorealisCard
                    key={char.characterId}
                    type="character"
                    showSubtitle={false}
                    data={{
                      id: char.characterId,
                      characterId: char.characterId,
                      namePrimary: char.namePrimary,
                      nameNative: char.nameNative,
                      image: char.image,
                      role: char.role,
                      actor: currentActor,
                      description: char.description,
                      gender: char.gender,
                      age: char.age,
                    }}
                  />
                )
              })}
            </BorealisCardGroup>
          ))}
        </div>
      )}
    </div>
  )
}
