"use client"

import React, { useState, useMemo } from "react"
import { Card, CardHeader, CardTitle, CardContent, Badge, Button, Input, Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, cn, toast } from "@NamelessLiberty/hephaestus"
import {
  IconAward,
  IconCrown,
  IconCode,
  IconFlame,
  IconPalette,
  IconSparkles,
  IconDeviceTv,
  IconDeviceTvOld,
  IconBook,
  IconBooks,
  IconMovie,
  IconHeadphones,
  IconBug,
  IconRocket,
  IconShieldCheck,
  IconLock,
  IconX,
  IconCheck,
  IconHelp,
  IconPlus,
  IconSearch,
  IconFolderHeart,
  IconDeviceGamepad,
  IconMoonStars,
  IconEyeOff,
  IconUsers,
  IconRefresh,
} from "@NamelessLiberty/hephaestus/icons"
import { getAllBadges, type IrisBadge } from "@NamelessLiberty/shared"
import { elysia } from "@/lib/elysia"
import { useUser } from "@NamelessLiberty/eleuthia/context/user-context"
import { useTranslations } from "next-intl"

export interface BadgeShowcaseCardProps {
  unlockedBadgeIds?: number[]
  showcaseBadgeIds?: number[]
  onShowcaseBadgeIdsChange: (ids: number[]) => void
  disabled?: boolean
}

export function renderBadgeIcon(iconName: string, className = "size-4"): React.JSX.Element {
  switch (iconName) {
    case "IconCrown":
      return <IconCrown className={className} />
    case "IconCode":
      return <IconCode className={className} />
    case "IconFlame":
      return <IconFlame className={className} />
    case "IconPalette":
      return <IconPalette className={className} />
    case "IconSparkles":
      return <IconSparkles className={className} />
    case "IconDeviceTv":
      return <IconDeviceTv className={className} />
    case "IconDeviceTvOld":
      return <IconDeviceTvOld className={className} />
    case "IconBook":
      return <IconBook className={className} />
    case "IconBooks":
      return <IconBooks className={className} />
    case "IconMovie":
      return <IconMovie className={className} />
    case "IconHeadphones":
      return <IconHeadphones className={className} />
    case "IconBug":
      return <IconBug className={className} />
    case "IconRocket":
      return <IconRocket className={className} />
    case "IconShieldCheck":
      return <IconShieldCheck className={className} />
    case "IconFolderHeart":
      return <IconFolderHeart className={className} />
    case "IconDeviceGamepad":
      return <IconDeviceGamepad className={className} />
    case "IconMoonStars":
      return <IconMoonStars className={className} />
    case "IconEyeOff":
      return <IconEyeOff className={className} />
    case "IconUsers":
      return <IconUsers className={className} />
    default:
      return <IconAward className={className} />
  }
}

export function BadgeShowcaseCard({ unlockedBadgeIds = [], showcaseBadgeIds = [], onShowcaseBadgeIdsChange, disabled = false }: BadgeShowcaseCardProps): React.JSX.Element {
  const tUi = useTranslations("navigation.settings.account.profile")
  const t = useTranslations("navigation.settings.account.profile")
  const { user, refetchUser } = useUser()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isSyncing, setIsSyncing] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [filterTab, setFilterTab] = useState<"all" | "unlocked" | "locked">("all")

  const allBadges = useMemo(() => getAllBadges(), [])
  const unlockedSet = useMemo(() => new Set(unlockedBadgeIds), [unlockedBadgeIds])
  const showcasedSet = useMemo(() => new Set(showcaseBadgeIds), [showcaseBadgeIds])

  // Do not show badges that are not earnable unless owned by the user
  const visibleBadges = useMemo(() => {
    return allBadges.filter((b) => b.earnable !== false || unlockedSet.has(b.id))
  }, [allBadges, unlockedSet])

  const showcasedBadges = useMemo(() => showcaseBadgeIds.map((id) => allBadges.find((b) => b.id === id)).filter((b): b is IrisBadge => Boolean(b)), [showcaseBadgeIds, allBadges])

  const unlockedCount = useMemo(() => visibleBadges.filter((b) => unlockedSet.has(b.id)).length, [visibleBadges, unlockedSet])
  const lockedCount = visibleBadges.length - unlockedCount

  const filteredBadges = useMemo(() => {
    return visibleBadges.filter((badge) => {
      const isUnlocked = unlockedSet.has(badge.id)

      if (filterTab === "unlocked" && !isUnlocked) return false
      if (filterTab === "locked" && isUnlocked) return false

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim()
        const isHidden = !isUnlocked && badge.hidden
        const nameMatch = !isHidden && badge.name.toLowerCase().includes(query)
        const descMatch = !isHidden && badge.description.toLowerCase().includes(query)
        const hiddenMatch = isHidden && ("secret achievement".includes(query) || "locked".includes(query) || "???".includes(query))

        return nameMatch || descMatch || hiddenMatch
      }

      return true
    })
  }, [visibleBadges, unlockedSet, filterTab, searchQuery])

  const handleToggleBadge = (badgeId: number) => {
    if (disabled) return
    const isUnlocked = unlockedSet.has(badgeId)

    if (!isUnlocked) {
      const badge = allBadges.find((b) => b.id === badgeId)
      if (badge?.hidden) {
        toast.info("Secret achievement. Keep exploring IRIS to unlock it!")
      } else if (badge) {
        toast.info(`${badge.name} is locked: ${badge.description}`)
      }
      return
    }

    if (showcasedSet.has(badgeId)) {
      onShowcaseBadgeIdsChange(showcaseBadgeIds.filter((id) => id !== badgeId))
      toast.success("Removed from showcase")
    } else {
      if (showcaseBadgeIds.length >= 10) {
        toast.error("Showcase limit reached (10/10). Remove a pinned badge first.")
      } else {
        onShowcaseBadgeIdsChange([...showcaseBadgeIds, badgeId])
        toast.success("Pinned to showcase")
      }
    }
  }

  const handleRemoveShowcase = (badgeId: number, e: React.MouseEvent) => {
    e.stopPropagation()
    if (disabled) return
    onShowcaseBadgeIdsChange(showcaseBadgeIds.filter((id) => id !== badgeId))
  }

  const handleSyncBadges = async () => {
    if (disabled || isSyncing || !user?.id) return
    setIsSyncing(true)
    try {
      const { data, error } = await elysia.eleuthia.users({ userId: user.id }).badges.evaluate.post()
      if (error) {
        const errorMsg = error && typeof error.value === "object" && error.value && "message" in error.value ? String((error.value as { message?: unknown }).message) : "Failed to sync achievements"
        toast.error(errorMsg)
        return
      }
      await refetchUser()
      if (data?.newlyAwardedCount && data.newlyAwardedCount > 0) {
        toast.success(`🎉 Unlocked ${data.newlyAwardedCount} new achievement badge(s)!`)
      } else {
        toast.info(data?.message || "All badge achievements are up to date.")
      }
    } catch {
      toast.error("Error evaluating achievements")
    } finally {
      setIsSyncing(false)
    }
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="gap-2 text-sm font-bold flex items-center">
              <IconAward className="size-4 text-primary-vibrant" />
              {tUi("badgesShowcaseTitle")}
            </CardTitle>
            <div className="gap-1.5 flex items-center">
              <span className="font-semibold text-[11px] text-(--color-grey-vibrant)">{t("showcaseLabel")}</span>
              <Badge variant={showcaseBadgeIds.length >= 10 ? "primary" : "secondary"}>{showcaseBadgeIds.length} / 10</Badge>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          {/* Active Showcase Slot Strip */}
          <div className="space-y-2">
            <div className="text-xs font-semibold flex items-center justify-between text-foreground">
              <span>{t("featuredShowcase")}</span>
              {showcaseBadgeIds.length > 0 && (
                <div className="gap-2 flex items-center">
                  <button type="button" disabled={disabled} onClick={() => onShowcaseBadgeIdsChange([])} className="font-medium cursor-pointer text-[11px] text-(--color-grey-vibrant) hover:text-foreground disabled:opacity-50">
                    {tUi("clearAll")}
                  </button>
                  <Button type="button" variant="outline" onClick={() => setIsModalOpen(true)} disabled={disabled}>
                    <IconAward className="size-3" />
                    <span>{t("selectBadge")}</span>
                  </Button>
                </div>
              )}
            </div>

            <div className="gap-2 rounded-xl p-2.5 flex min-h-[52px] flex-wrap items-center border border-border/40 bg-(--accent)/20">
              {showcasedBadges.length > 0 ? (
                showcasedBadges.map((badge) => (
                  <div
                    key={badge.id}
                    className="group gap-1.5 rounded-xl py-1 ps-2 pe-1.5 text-xs shadow-2xs hover:border-primary/40 flex items-center border border-border/60 bg-(--surface)/80 transition-all"
                    style={{ borderColor: `${badge.color}40` }}
                  >
                    <div style={{ color: badge.color }}>{renderBadgeIcon(badge.icon, "size-3.5")}</div>
                    <span className="text-xs font-semibold text-foreground">{badge.name}</span>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={(e) => handleRemoveShowcase(badge.id, e)}
                      className="inline-flex cursor-pointer items-center justify-center text-(--color-grey-vibrant) opacity-60 hover:text-negative-vibrant hover:opacity-100 disabled:opacity-30"
                      aria-label={`Remove ${badge.name} from showcase`}
                    >
                      <IconX className="size-3" />
                    </button>
                  </div>
                ))
              ) : (
                <div className="px-1 py-1 flex w-full items-center justify-between">
                  <span className="text-xs text-(--color-grey-vibrant)/70 italic">{t("noBadgesPinned")}</span>
                  <Button type="button" variant="outline" onClick={() => setIsModalOpen(true)} disabled={disabled}>
                    <IconAward className="size-3.5" />
                    <span>{t("selectBadge")}</span>
                  </Button>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Badges Catalog Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-2xl">
          <div className="min-w-0 gap-4 flex w-full flex-col">
            <DialogHeader>
              <div className="pe-8">
                <DialogTitle className="gap-2 text-base font-bold flex items-center">
                  <IconAward className="size-4.5 text-primary-vibrant" />
                  <span>{t("badgesAndAchievements")}</span>
                </DialogTitle>
              </div>
            </DialogHeader>

            {/* Search bar & Filter Tabs */}
            <div className="gap-2.5 sm:flex-row sm:items-center sm:justify-between flex flex-col">
              {/* Search Input */}
              <div className="relative flex-1">
                <IconSearch className="start-3 size-3.5 absolute top-1/2 -translate-y-1/2 text-(--color-grey-vibrant)" />
                <Input type="search" placeholder={t("searchBadges")} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="ps-8.5 pe-8 w-full" />
                {searchQuery && (
                  <button type="button" onClick={() => setSearchQuery("")} className="end-2.5 absolute top-1/2 -translate-y-1/2 cursor-pointer text-(--color-grey-vibrant) hover:text-foreground" aria-label={t("clearSearch")}>
                    <IconX className="size-3.5" />
                  </button>
                )}
              </div>

              {/* Filter Pills */}
              <div className="gap-1 rounded-xl p-1 flex shrink-0 items-center border border-border/40 bg-(--accent)/20">
                {(
                  [
                    { key: "all", label: `All (${visibleBadges.length})` },
                    { key: "unlocked", label: `Available (${unlockedCount})` },
                    { key: "locked", label: `Locked (${lockedCount})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setFilterTab(tab.key)}
                    className={cn(
                      "px-2.5 py-1 text-xs font-medium cursor-pointer rounded-lg transition-colors",
                      filterTab === tab.key ? "font-semibold shadow-2xs bg-(--surface) text-foreground" : "text-(--color-grey-vibrant) hover:bg-(--accent)/40 hover:text-foreground"
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Badges Grid / Catalog */}
            <div className="pe-1 max-h-[50vh] overflow-y-auto">
              {filteredBadges.length > 0 ? (
                <div className="gap-2.5 sm:grid-cols-2 grid grid-cols-1">
                  {filteredBadges.map((badge) => {
                    const isUnlocked = unlockedSet.has(badge.id)
                    const isShowcased = showcasedSet.has(badge.id)
                    const isHidden = !isUnlocked && badge.hidden

                    if (isUnlocked) {
                      return (
                        <button
                          key={badge.id}
                          type="button"
                          onClick={() => handleToggleBadge(badge.id)}
                          className={cn(
                            "group gap-3 rounded-xl p-2.5 relative flex cursor-pointer items-start border text-start transition-all",
                            isShowcased ? "shadow-xs bg-(--accent)/30 ring-1" : "hover:shadow-xs border-border/60 bg-(--surface)/60 hover:border-border hover:bg-(--accent)/40"
                          )}
                          style={
                            isShowcased
                              ? {
                                  borderColor: `${badge.color}80`,
                                }
                              : undefined
                          }
                        >
                          <div
                            className="size-9 rounded-xl shadow-2xs flex shrink-0 items-center justify-center border transition-transform group-hover:scale-105"
                            style={{
                              backgroundColor: `${badge.color}15`,
                              color: badge.color,
                              borderColor: `${badge.color}40`,
                            }}
                          >
                            {renderBadgeIcon(badge.icon, "size-4.5")}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="gap-1.5 flex items-center justify-between">
                              <span className="text-xs font-bold truncate text-foreground">{badge.name}</span>
                              {isShowcased ? (
                                <Badge style={{ backgroundColor: badge.color }}>
                                  <IconCheck className="size-2.5" />
                                  {tUi("pinned")}
                                </Badge>
                              ) : (
                                <span className="gap-0.5 font-medium flex shrink-0 items-center text-[10px] text-(--color-grey-vibrant) opacity-0 transition-opacity group-hover:opacity-100">
                                  <IconPlus className="size-2.5" /> {tUi("pin")}
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 leading-tight line-clamp-2 text-[11px] text-(--color-grey-vibrant)">{badge.description}</p>
                          </div>
                        </button>
                      )
                    }

                    return (
                      <div
                        key={badge.id}
                        onClick={() => handleToggleBadge(badge.id)}
                        className="gap-3 rounded-xl p-2.5 flex cursor-pointer items-start border border-dashed border-border/40 bg-(--accent)/10 text-start opacity-70 transition-all hover:bg-(--accent)/20 hover:opacity-90"
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault()
                            handleToggleBadge(badge.id)
                          }
                        }}
                      >
                        <div className="size-9 rounded-xl flex shrink-0 items-center justify-center border border-border/30 bg-(--accent)/30 text-(--color-grey-vibrant)/60">
                          {isHidden ? <IconHelp className="size-4.5" /> : <IconLock className="size-4.5" />}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="gap-1.5 flex items-center justify-between">
                            <span className="text-xs font-semibold truncate text-(--color-grey-vibrant)">{isHidden ? "???" : badge.name}</span>
                            <Badge variant="outline">
                              <IconLock className="size-2.5" />
                              {tUi("locked")}
                            </Badge>
                          </div>
                          <p className="mt-0.5 leading-tight line-clamp-2 text-[11px] text-(--color-grey-vibrant)/70">{isHidden ? "Secret achievement. Keep exploring to unlock." : badge.description}</p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="py-10 flex flex-col items-center justify-center text-center">
                  <div className="size-9 rounded-xl flex items-center justify-center border border-border/40 bg-(--accent)/30 text-(--color-grey-vibrant)/60">
                    <IconSearch className="size-4" />
                  </div>
                  <p className="mt-2 text-xs font-semibold text-foreground">{t("noBadgesFound")}</p>
                  <p className="mt-0.5 text-[11px] text-(--color-grey-vibrant)">{searchQuery ? `No badges match "${searchQuery}". Try a different keyword.` : "No badges match the selected filter."}</p>
                  {searchQuery && (
                    <Button type="button" variant="ghost" onClick={() => setSearchQuery("")} className="mt-2">
                      {t("clearSearch")}
                    </Button>
                  )}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <DialogFooter className="pt-3 sm:justify-between flex w-full flex-row items-center justify-between border-t border-border/40">
              <div className="gap-2 text-xs flex items-center">
                <span className="text-(--color-grey-vibrant)">{t("showcaseLabel")}</span>
                <Badge variant={showcaseBadgeIds.length >= 10 ? "primary" : "secondary"}>{showcaseBadgeIds.length} / 10</Badge>
                {showcaseBadgeIds.length > 0 && (
                  <button type="button" onClick={() => onShowcaseBadgeIdsChange([])} className="ms-1 cursor-pointer text-[11px] text-(--color-grey-vibrant) underline underline-offset-2 hover:text-foreground">
                    {tUi("clearAll")}
                  </button>
                )}
              </div>

              <div className="gap-2 flex items-center">
                <Button type="button" variant="outline" onClick={handleSyncBadges} disabled={disabled || isSyncing}>
                  <IconRefresh className={cn("size-3.5", isSyncing && "animate-spin")} />
                  <span>{isSyncing ? tUi("checking") : tUi("syncAchievements")}</span>
                </Button>

                <Button type="button" onClick={() => setIsModalOpen(false)}>
                  {tUi("done")}
                </Button>
              </div>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
