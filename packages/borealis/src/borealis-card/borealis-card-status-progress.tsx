"use client"

import React, { useState } from "react"
import { IconCheck, IconPlus } from "@NamelessLiberty/hephaestus/icons"

import {
  Button,
  Dropdown,
  DropdownContent,
  DropdownItem,
  DropdownTrigger,
  cn,
  useDropdown,
} from "@NamelessLiberty/hephaestus"

import { useBorealisCard } from "../borealis-card-context"
import { getMediaListStatusIcon } from "../media-list-status-badge"
import { getMediaListStatusColor } from "../status"
import { getMediaListStatusText, normalizeListStatus, type ListStatus } from "../media-list-status-text"

import { STATUS_DROPDOWN_OPTIONS } from "./shared"

function BorealisProgressCustomInput({ max, unit, onApply }: { max?: number | null; unit?: string; onApply: (amount: number) => void }) {
  const [val, setVal] = useState<string>("")
  const { setOpen } = useDropdown()

  const handleApply = () => {
    const num = parseInt(val, 10)
    if (isNaN(num) || num <= 0) return
    const clamped = typeof max === "number" && max > 0 ? Math.min(num, max) : num
    onApply(clamped)
    setVal("")
    setOpen(false)
  }

  return (
    <div
      className="flex items-center gap-1.5 px-1.5 py-1"
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
      }}
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <IconPlus className="size-3 shrink-0 text-primary-vibrant" />
      <input
        type="number"
        min={1}
        max={max ?? undefined}
        value={val}
        onChange={(e) => setVal(e.target.value)}
        onKeyDown={(e) => {
          e.stopPropagation()
          if (e.key === "Enter") {
            e.preventDefault()
            handleApply()
          }
        }}
        placeholder="0"
        className="h-5 w-9 [appearance:textfield] rounded border border-primary/40 bg-(--surface) px-1 font-mono text-[10px] text-(--foreground) placeholder:text-grey-vibrant focus:border-primary focus:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
      {unit && <span className="shrink-0 text-[9px] font-medium text-(--foreground)/80">{unit}</span>}
      <Button
        variant="ghost"
        size="xs"
        iconOnly
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          handleApply()
        }}
        className="ms-auto size-5 shrink-0 cursor-pointer rounded bg-primary-vibrant/20 text-primary-vibrant hover:bg-primary-vibrant hover:text-primary-vibrant-foreground"
        aria-label="Apply custom increment"
      >
        <IconCheck className="size-3" />
      </Button>
    </div>
  )
}

export function BorealisCardStatusProgress() {
  const { data, config, setLocalStatus, setLocalProgress } = useBorealisCard()

  const effectiveOnStatusChange = config.onStatusChange
  const effectiveOnIncrementVolume = config.onIncrementVolume

  const isEntity = data.type === "character" || data.type === "staff" || data.type === "studio"

  if (isEntity || config.showExtras === false) return null

  const isMovie = data.type === "movie" || data.type === "movies"
  const isReleasingMedia = String((data.raw?.media ?? data.raw)?.status ?? "").toUpperCase() === "RELEASING"
  const hasListStatus = Boolean(data.listStatus)
  const shouldShowProgress = !isMovie && config.showProgress !== false && Boolean(data.progress)

  if (!hasListStatus && !shouldShowProgress) return null

  const segmentBtnClass = "h-5 gap-1 rounded-none px-1.5 font-mono text-[10px] font-bold text-(--foreground) select-none cursor-pointer"
  const segmentSpanClass = "inline-flex h-5 items-center px-1.5 font-mono text-[10px] font-medium text-(--foreground) tabular-nums"
  const dropdownContentClass = "z-[100]! w-auto min-w-[130px] text-[10px] whitespace-nowrap shadow-2xl"

  return (
    <div
      className="pointer-events-auto inline-flex items-center divide-x divide-primary/30 overflow-hidden rounded-(--radius-md) border border-(--frost-border) bg-(--frost-bg) shadow-md [backdrop-filter:blur(var(--frost-blur))_saturate(var(--frost-saturate))]"
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
      }}
    >
      {/* Status Icon Segment */}
      {hasListStatus &&
        (() => {
          const canonicalStatus: ListStatus = normalizeListStatus(data.listStatus) ?? "IN_PROGRESS"
          const StatusIcon = getMediaListStatusIcon(canonicalStatus, data.type)
          const statusColor = getMediaListStatusColor(canonicalStatus)
          const currentLabel = getMediaListStatusText(canonicalStatus, data.type)

          if (effectiveOnStatusChange) {
            return (
              <Dropdown>
                <DropdownTrigger
                  variant="ghost"
                  size="xs"
                  iconOnly
                  className={cn("h-5 w-6 cursor-pointer rounded-none p-0", statusColor)}
                  aria-label={`Status: ${currentLabel}. Click to change.`}
                >
                  <StatusIcon className="size-3.5 stroke-2" aria-hidden="true" />
                </DropdownTrigger>
                <DropdownContent side="bottom" align="start" effect="frost" className={cn(dropdownContentClass, "min-w-[120px]")}>
                  {STATUS_DROPDOWN_OPTIONS.filter((opt) => !(isReleasingMedia && opt === "COMPLETED")).map((opt) => {
                    const OptIcon = getMediaListStatusIcon(opt, data.type)
                    const optColor = getMediaListStatusColor(opt)
                    const optLabel = getMediaListStatusText(opt, data.type)
                    const isSelected = canonicalStatus === opt
                    return (
                      <DropdownItem
                        key={opt}
                        onClick={() => {
                          setLocalStatus?.(opt)
                          if (opt === "COMPLETED" && typeof data.progress?.max === "number" && data.progress.max > 0) {
                            setLocalProgress?.(data.progress.max)
                          }
                          effectiveOnStatusChange(opt)
                        }}
                        className="flex min-h-6 cursor-pointer items-center gap-1.5 px-2 py-1 text-[10px] font-medium whitespace-nowrap"
                      >
                        <OptIcon className={cn("size-3 shrink-0", optColor)} />
                        <span className={cn(isSelected && "font-bold text-(--foreground)")}>{optLabel}</span>
                        {isSelected && <IconCheck className="ms-auto size-3 shrink-0 text-primary-vibrant" />}
                      </DropdownItem>
                    )
                  })}
                </DropdownContent>
              </Dropdown>
            )
          }

          return (
            <div className={cn("flex h-5 w-6 items-center justify-center", statusColor)} title={currentLabel}>
              <StatusIcon className="size-3.5 stroke-2" aria-hidden="true" />
            </div>
          )
        })()}

      {/* Progress Segments */}
      {shouldShowProgress &&
        data.progress &&
        (() => {
          const isTv = data.type === "tv"
          const isMangaOrBook = data.type === "manga" || data.type === "books" || data.type === "book"
          const isGame = data.type === "games" || data.type === "game"
          const isOther = data.type === "other"

          const canIncrement = Boolean(config.onIncrement || effectiveOnIncrementVolume)

          if (isTv && data.progress.seasonNumber) {
            const epNum = data.progress.episodeNumber ?? data.progress.current ?? 0
            const epStr = epNum < 100 ? String(epNum).padStart(2, "0") : String(epNum)
            const maxEpInSeason = data.progress.seasonEpisodeCount
            const maxEpStr = maxEpInSeason ? (maxEpInSeason < 100 ? String(maxEpInSeason).padStart(2, "0") : String(maxEpInSeason)) : null
            const remainingInSeason = maxEpInSeason && maxEpInSeason > epNum ? maxEpInSeason - epNum : 0
            const remainingTotal = data.progress.max && data.progress.max > data.progress.current ? data.progress.max - data.progress.current : 0
            const nextSeasonEpCount = data.progress.nextSeasonEpisodeCount
            const nextSeasonNum = data.progress.nextSeasonNumber
            const hasMoreSeasons = data.progress.hasMoreSeasons
            const currentSeasonNum = data.progress.seasonNumber

            return (
              <>
                {canIncrement ? (
                  <Dropdown>
                    <DropdownTrigger
                      variant="ghost"
                      size="xs"
                      disabled={config.isIncrementDisabled}
                      className={segmentBtnClass}
                    >
                      <span>S{currentSeasonNum}</span>
                    </DropdownTrigger>
                    <DropdownContent side="bottom" align="start" effect="frost" className={dropdownContentClass}>
                      {remainingInSeason > 0 ? (
                        <DropdownItem onClick={() => config.onIncrement?.(remainingInSeason)} className="min-h-6 px-2 py-1 text-[10px] font-semibold whitespace-nowrap text-primary-vibrant">
                          <IconCheck className="me-1.5 size-3 shrink-0 text-primary-vibrant" />
                          Finish Season
                        </DropdownItem>
                      ) : nextSeasonEpCount && nextSeasonEpCount > 0 ? (
                        <DropdownItem onClick={() => config.onIncrement?.(nextSeasonEpCount)} className="min-h-6 px-2 py-1 text-[10px] font-semibold whitespace-nowrap text-primary-vibrant">
                          <IconPlus className="me-1.5 size-3 shrink-0 text-primary-vibrant" />1 Season
                        </DropdownItem>
                      ) : hasMoreSeasons && nextSeasonNum ? (
                        <DropdownItem disabled className="min-h-6 cursor-default px-2 py-1 text-[9px] whitespace-nowrap text-(--foreground)/75">
                          Season {nextSeasonNum} (TBA)
                        </DropdownItem>
                      ) : (
                        <DropdownItem disabled className="min-h-6 cursor-default px-2 py-1 text-[9px] whitespace-nowrap text-(--foreground)/75">
                          Season {currentSeasonNum} Complete
                        </DropdownItem>
                      )}
                    </DropdownContent>
                  </Dropdown>
                ) : (
                  <span className={segmentSpanClass}>S{currentSeasonNum}</span>
                )}

                {canIncrement ? (
                  <Dropdown>
                    <DropdownTrigger
                      variant="ghost"
                      size="xs"
                      disabled={config.isIncrementDisabled}
                      className={segmentBtnClass}
                    >
                      <span>
                        E{epStr}
                        {maxEpStr ? (
                          <>
                            <span className="text-primary-vibrant">/</span>
                            {maxEpStr}
                          </>
                        ) : null}
                      </span>
                    </DropdownTrigger>
                    <DropdownContent side="bottom" align="start" effect="frost" className={dropdownContentClass}>
                      <DropdownItem onClick={() => config.onIncrement?.(1)} className="min-h-6 px-2 py-1 text-[10px] font-medium whitespace-nowrap">
                        <IconPlus className="me-1.5 size-3 shrink-0 text-primary-vibrant" />1 Ep
                      </DropdownItem>
                      <BorealisProgressCustomInput max={remainingTotal > 0 ? remainingTotal : undefined} unit="eps" onApply={(amount) => config.onIncrement?.(amount)} />
                      {!isReleasingMedia && remainingTotal > 1 && (
                        <DropdownItem onClick={() => config.onIncrement?.(remainingTotal)} className="min-h-6 px-2 py-1 text-[10px] font-semibold whitespace-nowrap text-emerald-400">
                          <IconCheck className="me-1.5 size-3 shrink-0 text-emerald-400" />
                          Finish Series
                        </DropdownItem>
                      )}
                    </DropdownContent>
                  </Dropdown>
                ) : (
                  <span className={segmentSpanClass}>
                    E{epStr}
                    {maxEpStr ? (
                      <>
                        <span className="text-primary-vibrant">/</span>
                        {maxEpStr}
                      </>
                    ) : null}
                  </span>
                )}
              </>
            )
          }

          if (isMangaOrBook) {
            const volCur = data.progress.volumeCurrent ?? 0
            const volMax = data.progress.volumeMax
            const chCur = data.progress.chapterCurrent ?? data.progress.current ?? 0
            const chMax = data.progress.chapterMax ?? data.progress.max
            const hasVolumes = volMax !== null || volCur > 0

            return (
              <>
                {canIncrement ? (
                  <Dropdown>
                    <DropdownTrigger
                      variant="ghost"
                      size="xs"
                      disabled={config.isIncrementDisabled}
                      className={segmentBtnClass}
                    >
                      <span>
                        CH{chCur}
                        {chMax ? (
                          <>
                            <span className="text-primary-vibrant">/</span>
                            {chMax}
                          </>
                        ) : null}
                      </span>
                    </DropdownTrigger>
                    <DropdownContent side="bottom" align="start" effect="frost" className={dropdownContentClass}>
                      <DropdownItem onClick={() => config.onIncrement?.(1)} className="min-h-6 px-2 py-1 text-[10px] font-medium whitespace-nowrap">
                        <IconPlus className="me-1.5 size-3 shrink-0 text-primary-vibrant" />1 Ch
                      </DropdownItem>
                      <BorealisProgressCustomInput max={chMax && chMax > chCur ? chMax - chCur : undefined} unit="chs" onApply={(amount) => config.onIncrement?.(amount)} />
                      {chMax && chMax > chCur + 1 && (
                        <DropdownItem onClick={() => config.onIncrement?.(chMax - chCur)} className="min-h-6 px-2 py-1 text-[10px] font-semibold whitespace-nowrap text-emerald-400">
                          <IconCheck className="me-1.5 size-3 shrink-0 text-emerald-400" />
                          Finish Chapters
                        </DropdownItem>
                      )}
                    </DropdownContent>
                  </Dropdown>
                ) : (
                  <span className={segmentSpanClass}>
                    CH{chCur}
                    {chMax ? (
                      <>
                        <span className="text-primary-vibrant">/</span>
                        {chMax}
                      </>
                    ) : null}
                  </span>
                )}

                {hasVolumes &&
                  (canIncrement && effectiveOnIncrementVolume ? (
                    <Dropdown>
                      <DropdownTrigger
                        variant="ghost"
                        size="xs"
                        disabled={config.isIncrementDisabled}
                        className={segmentBtnClass}
                      >
                        <span>
                          V{volCur}
                          {volMax ? (
                            <>
                              <span className="text-primary-vibrant">/</span>
                              {volMax}
                            </>
                          ) : null}
                        </span>
                      </DropdownTrigger>
                      <DropdownContent side="bottom" align="start" effect="frost" className={dropdownContentClass}>
                        <DropdownItem onClick={() => effectiveOnIncrementVolume(1)} className="min-h-6 px-2 py-1 text-[10px] font-medium whitespace-nowrap">
                          <IconPlus className="me-1.5 size-3 shrink-0 text-primary-vibrant" />1 Vol
                        </DropdownItem>
                        <BorealisProgressCustomInput max={volMax && volMax > volCur ? volMax - volCur : undefined} unit="vols" onApply={(amount) => effectiveOnIncrementVolume(amount)} />
                        {volMax && volMax > volCur + 1 && (
                          <DropdownItem onClick={() => effectiveOnIncrementVolume(volMax - volCur)} className="min-h-6 px-2 py-1 text-[10px] font-semibold whitespace-nowrap text-cyan-400">
                            <IconCheck className="me-1.5 size-3 shrink-0 text-cyan-400" />
                            Finish Volumes
                          </DropdownItem>
                        )}
                      </DropdownContent>
                    </Dropdown>
                  ) : (
                    <span className={segmentSpanClass}>
                      V{volCur}
                      {volMax ? (
                        <>
                          <span className="text-primary-vibrant">/</span>
                          {volMax}
                        </>
                      ) : null}
                    </span>
                  ))}
              </>
            )
          }

          let progressDisplayLabel: React.ReactNode = ""
          if (isGame) {
            progressDisplayLabel = `${data.progress.current} Hours`
          } else if (isOther) {
            progressDisplayLabel = (
              <>
                {data.progress.current}
                {data.progress.max ? (
                  <>
                    <span className="px-0.5 font-normal text-grey-vibrant/40">/</span>
                    <span>{data.progress.max}</span>
                  </>
                ) : null}
                {data.progress.unit ? <span className="ms-1 font-normal text-grey-vibrant">{data.progress.unit}</span> : null}
              </>
            )
          } else {
            progressDisplayLabel = (
              <>
                {data.progress.current}
                {data.progress.max ? (
                  <>
                    {" "}
                    <span className="text-primary-vibrant">/</span> {data.progress.max}
                  </>
                ) : null}{" "}
                {data.progress.unit ?? "Ep"}
              </>
            )
          }

          return canIncrement ? (
            <Dropdown>
              <DropdownTrigger
                variant="ghost"
                size="xs"
                disabled={config.isIncrementDisabled}
                className={segmentBtnClass}
              >
                <span>{progressDisplayLabel}</span>
              </DropdownTrigger>
              <DropdownContent side="bottom" align="start" effect="frost" className={dropdownContentClass}>
                {isGame ? (
                  <>
                    <DropdownItem onClick={() => config.onIncrement?.(1)} className="min-h-6 px-2 py-1 text-[10px] font-medium whitespace-nowrap">
                      <IconPlus className="me-1.5 size-3 shrink-0 text-primary-vibrant" />1 Hour
                    </DropdownItem>
                    <BorealisProgressCustomInput unit="hrs" onApply={(amount) => config.onIncrement?.(amount)} />
                  </>
                ) : (
                  <>
                    <DropdownItem onClick={() => config.onIncrement?.(1)} className="min-h-6 px-2 py-1 text-[10px] font-medium whitespace-nowrap">
                      <IconPlus className="me-1.5 size-3 shrink-0 text-primary-vibrant" />1 {data.progress.unit}
                    </DropdownItem>
                    <BorealisProgressCustomInput
                      max={data.progress.max && data.progress.max > data.progress.current ? data.progress.max - data.progress.current : undefined}
                      unit={data.progress.unit}
                      onApply={(amount) => config.onIncrement?.(amount)}
                    />
                    {data.progress.max && data.progress.max > data.progress.current + 1 && (
                      <DropdownItem onClick={() => config.onIncrement?.(data.progress!.max! - data.progress!.current)} className="min-h-6 px-2 py-1 text-[10px] font-semibold whitespace-nowrap text-emerald-400">
                        <IconCheck className="me-1.5 size-3 shrink-0 text-emerald-400" />
                        Finish Series
                      </DropdownItem>
                    )}
                  </>
                )}
              </DropdownContent>
            </Dropdown>
          ) : (
            <span className={segmentSpanClass}>{progressDisplayLabel}</span>
          )
        })()}
    </div>
  )
}
