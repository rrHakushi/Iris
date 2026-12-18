"use client"

import React, { memo } from "react"
import { useTranslations } from "next-intl"
import { IconExternalLink, IconInfoCircle } from "@NamelessLiberty/hephaestus/icons"
import { Card, Separator, cn } from "@NamelessLiberty/hephaestus"
import type { InfoboxItem } from "./types"

export interface KiroshiInfoboxProps {
  infoboxes: InfoboxItem[]
  className?: string
}

export const KiroshiInfobox = memo(function KiroshiInfobox({ infoboxes, className }: KiroshiInfoboxProps): React.JSX.Element | null {
  const t = useTranslations("kiroshi.infobox")

  if (!infoboxes || infoboxes.length === 0) return null

  return (
    <aside className={cn("space-y-4 lg:w-80 w-full shrink-0", className)} aria-label={t("knowledgePanel")}>
      {infoboxes.map((ib, idx) => (
        <Card key={`${ib.infobox}-${idx}`} className="gap-3.5 p-4 text-start">
          {ib.img_src && (
            <div className="aspect-video rounded-xl relative w-full overflow-hidden bg-(--accent)/40">
              <img
                src={ib.img_src}
                alt={ib.infobox}
                className="size-full object-cover"
                loading="lazy"
                onError={(e) => {
                  e.currentTarget.parentElement?.classList.add("hidden")
                }}
              />
            </div>
          )}

          <div className="space-y-1">
            <div className="gap-1.5 text-xs flex items-center text-(--color-grey-vibrant)">
              <IconInfoCircle className="size-3.5 shrink-0" />
              <span className="font-medium">{t("knowledgePanel")}</span>
            </div>
            <h3 className="text-base leading-snug font-bold text-(--foreground)">{ib.infobox}</h3>
            {ib.content && <p className="mt-1 text-xs leading-relaxed line-clamp-6 text-(--color-grey-vibrant)">{ib.content}</p>}
          </div>

          {ib.attributes && ib.attributes.length > 0 && (
            <>
              <Separator />
              <div className="space-y-1.5 text-xs">
                {ib.attributes.slice(0, 6).map((attr, aIdx) => {
                  if (!attr) return null
                  const label = attr.label || ""
                  const value = attr.value || ""
                  if (!label && !value) return null
                  return (
                    <div key={aIdx} className="gap-2 flex justify-between">
                      <span className="shrink-0 text-(--color-grey-vibrant)">{label}</span>
                      <span className="font-medium text-end break-all text-(--foreground)">{typeof value === "string" ? value : JSON.stringify(value)}</span>
                    </div>
                  )
                })}
              </div>
            </>
          )}

          {ib.urls && ib.urls.length > 0 && (
            <>
              <Separator />
              <div className="gap-2 flex flex-wrap">
                {ib.urls.map((u, uIdx) => {
                  if (!u || !u.url) return null
                  return (
                    <a key={uIdx} href={u.url} className="gap-1 text-xs font-medium inline-flex items-center text-(--color-primary-vibrant) hover:underline">
                      <span>{u.title || t("reference")}</span>
                      <IconExternalLink className="size-3" />
                    </a>
                  )
                })}
              </div>
            </>
          )}
        </Card>
      ))}
    </aside>
  )
})
