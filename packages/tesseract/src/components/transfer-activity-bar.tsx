"use client"

import React from "react"
import { useTranslations } from "next-intl"
import { IconArrowDownLeft, IconArrowUpRight, IconCheck, IconTrash, IconX } from "@NamelessLiberty/hephaestus/icons"
import { Badge, Button, Progress, cn } from "@NamelessLiberty/hephaestus"
import { useTesseract } from "@NamelessLiberty/tesseract/context/tesseract-context"
import { formatBytes, formatEta, formatSpeed } from "@NamelessLiberty/tesseract/lib/device-info"

export function TransferActivityBar({
  embedded = false,
}: {
  embedded?: boolean
} = {}) {
  const t = useTranslations("tesseract")
  const { transfers, cancelTransfer, clearCompletedTransfers } = useTesseract()

  if (transfers.length === 0) return null

  const hasFinished = transfers.some((item) => item.status !== "active" && item.status !== "pending-approval")

  return (
    <section className={embedded ? "gap-2 flex flex-col" : "rounded-2xl p-4 shadow-xs border border-border/70 bg-(--surface)/60"}>
      <div className="mb-3 gap-2 flex items-center justify-between">
        <div className="gap-2 flex items-center">
          <h2 className="text-sm font-semibold text-foreground">{t("transfers.title")}</h2>
          <Badge variant="secondary">{transfers.length}</Badge>
        </div>

        {hasFinished && (
          <Button type="button" variant="ghost" onClick={clearCompletedTransfers}>
            <IconTrash data-icon="inline-start" className="size-3.5" />
            <span>{t("transfers.clearHistory")}</span>
          </Button>
        )}
      </div>

      <ul className="gap-2 flex flex-col">
        {transfers.map((task) => {
          const pct = task.totalBytes > 0 ? Math.min(100, Math.round((task.transferredBytes / task.totalBytes) * 100)) : task.status === "completed" ? 100 : 0
          const isRunning = task.status === "active" || task.status === "pending-approval"

          return (
            <li key={task.id} className="gap-2 rounded-xl p-3 flex flex-col border border-border/60 bg-background/70">
              <div className="gap-2 flex flex-wrap items-center justify-between">
                <div className="min-w-0 gap-2 flex items-center">
                  <div className={cn("size-7 flex shrink-0 items-center justify-center rounded-lg", task.direction === "send" ? "bg-lime-500/15 text-lime-500" : "bg-(--accent) text-foreground")}>
                    {task.direction === "send" ? <IconArrowUpRight className="size-4" /> : <IconArrowDownLeft className="size-4" />}
                  </div>

                  <div className="min-w-0">
                    <div className="gap-1.5 flex items-center">
                      <span className="text-xs font-medium truncate text-foreground">{task.itemsSummary}</span>
                      <Badge variant="outline">{task.mode === "direct" ? t("transfers.modeDirect") : t("transfers.modePull")}</Badge>
                    </div>
                    <p className="text-[11px] text-(--color-grey-vibrant)">
                      {task.direction === "send"
                        ? t("transfers.sendingTo", { peer: task.peerAlias })
                        : t("transfers.receivingFrom", {
                            peer: task.peerAlias,
                          })}
                    </p>
                  </div>
                </div>

                <div className="gap-2 text-xs flex items-center">
                  {task.status === "active" && (
                    <span className="text-[11px] text-(--color-grey-vibrant) tabular-nums">
                      {formatBytes(task.transferredBytes)} / {formatBytes(task.totalBytes)} · {formatSpeed(task.speedBytesPerSec)} · {formatEta(task.etaSeconds)}
                    </span>
                  )}

                  {task.status === "pending-approval" && <Badge variant="warning">{t("transfers.awaitingApproval")}</Badge>}

                  {task.status === "completed" && (
                    <Badge variant="positive">
                      <IconCheck className="size-3" />
                      <span>{t("transfers.completed")}</span>
                    </Badge>
                  )}

                  {(task.status === "failed" || task.status === "declined" || task.status === "cancelled") && (
                    <Badge variant="destructive">{task.error || (task.status === "declined" ? t("transfers.declined") : task.status === "cancelled" ? t("transfers.cancelled") : t("transfers.failed"))}</Badge>
                  )}

                  {isRunning && (
                    <Button type="button" iconOnly variant="ghost" onClick={() => cancelTransfer(task.id)} aria-label={t("common.cancel")}>
                      <IconX className="size-3.5" />
                    </Button>
                  )}
                </div>
              </div>

              {isRunning && <Progress value={pct} aria-label={task.itemsSummary} />}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
