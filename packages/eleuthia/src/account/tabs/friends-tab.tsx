"use client"

import React, { useState, useEffect, useMemo, useCallback } from "react"
import { useTranslations } from "next-intl"
import Link from "next/link"
import Image from "next/image"
import { elysia } from "@/lib/elysia"
import { Badge, Button, Input, Tooltip, TooltipContent, TooltipTrigger, cn } from "@NamelessLiberty/hephaestus"
import { IconUsers, IconSearch, IconEyeOff, IconArrowRight, IconPencil, IconX, IconUserHeart } from "@NamelessLiberty/hephaestus/icons"
import { getDisplayNameStyleCss, getDisplayNameEffectClasses, getBadgeById, getProfileCustomization } from "@NamelessLiberty/shared"
import { renderBadgeIcon } from "@/components/navigation/settings-tabs/account/profile/badge-showcase-card"

export interface ProfileFriendsTabProps {
  username: string
  userId?: string
  isOwner: boolean
}

interface FriendCardItem {
  id: string
  friendId: string
  nickname: string | null
  isPrivate: boolean
  createdAt: string
  user: {
    id: string
    username: string
    customization: any
    createdAt: string
  }
}

const friendsClientCache = new Map<string, { friends: FriendCardItem[]; timestamp: number }>()
const friendsInFlightRequests = new Map<string, Promise<any>>()
const FRIENDS_CACHE_TTL_MS = 60 * 1000 // 1 minute

export function invalidateFriendsCache(key?: string) {
  if (key) {
    friendsClientCache.delete(key)
  } else {
    friendsClientCache.clear()
  }
}

export function ProfileFriendsTab({ username, userId, isOwner }: ProfileFriendsTabProps): React.JSX.Element {
  const t = useTranslations("eleuthia.profile.friends")
  const cacheKey = userId || username
  const cached = friendsClientCache.get(cacheKey)
  const isFresh = Boolean(cached && Date.now() - cached.timestamp < FRIENDS_CACHE_TTL_MS)

  const [friends, setFriends] = useState<FriendCardItem[]>(() => (isFresh && cached ? cached.friends : []))
  const [isLoading, setIsLoading] = useState(!isFresh)
  const [searchQuery, setSearchQuery] = useState("")

  const fetchUserFriends = useCallback(
    async (forceRefresh = false) => {
      if (!forceRefresh) {
        const entry = friendsClientCache.get(cacheKey)
        if (entry && Date.now() - entry.timestamp < FRIENDS_CACHE_TTL_MS) {
          setFriends(entry.friends)
          setIsLoading(false)
          return
        }

        const inFlight = friendsInFlightRequests.get(cacheKey)
        if (inFlight) {
          try {
            const res = await inFlight
            if (!res.error && res.data?.success) {
              const rawFriends = (res.data as any).friends || (res.data as any).data || []
              const list: FriendCardItem[] = rawFriends.map((f: any) => ({
                id: f.friendId || f.id,
                friendId: f.friendId || f.id,
                nickname: f.nickname ?? null,
                isPrivate: Boolean(f.isPrivate),
                createdAt: f.createdAt,
                user: {
                  id: f.user?.id || f.friendId,
                  username: f.user?.username || "",
                  customization: f.user?.customization || {},
                  createdAt: f.createdAt,
                  displayName: f.user?.displayName,
                  avatarUrl: f.user?.avatarUrl,
                },
              }))
              setFriends(list)
            }
          } catch {}
          setIsLoading(false)
          return
        }
      }

      setIsLoading(true)

      const promise = (async () => {
        return userId ? await elysia.eleuthia.users({ userId }).friends.get({ query: { limit: 50 } }) : await elysia.eleuthia.friends.get({ query: { limit: 50 } })
      })().finally(() => {
        friendsInFlightRequests.delete(cacheKey)
      })

      friendsInFlightRequests.set(cacheKey, promise)

      try {
        const res = await promise

        if (!res.error && res.data?.success) {
          const rawFriends = (res.data as any).friends || (res.data as any).data || []
          const list: FriendCardItem[] = rawFriends.map((f: any) => ({
            id: f.friendId || f.id,
            friendId: f.friendId || f.id,
            nickname: f.nickname ?? null,
            isPrivate: Boolean(f.isPrivate),
            createdAt: f.createdAt,
            user: {
              id: f.user?.id || f.friendId,
              username: f.user?.username || "",
              customization: f.user?.customization || {},
              createdAt: f.createdAt,
              displayName: f.user?.displayName,
              avatarUrl: f.user?.avatarUrl,
            },
          }))
          friendsClientCache.set(cacheKey, {
            friends: list,
            timestamp: Date.now(),
          })
          setFriends(list)
        }
      } catch (err) {
        console.error("[ProfileFriendsTab] Error fetching friends:", err)
      } finally {
        setIsLoading(false)
      }
    },
    [userId, cacheKey]
  )

  useEffect(() => {
    fetchUserFriends()
  }, [fetchUserFriends])

  const filteredFriends = useMemo(() => {
    if (!searchQuery.trim()) return friends
    const q = searchQuery.toLowerCase()
    return friends.filter((f) => f.user.username.toLowerCase().includes(q) || (f.nickname && f.nickname.toLowerCase().includes(q)) || (f.user.customization?.displayName && String(f.user.customization.displayName).toLowerCase().includes(q)))
  }, [friends, searchQuery])

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="gap-3 sm:flex-row sm:items-center sm:justify-between flex flex-col">
        <div className="gap-2 flex items-center">
          <IconUsers className="size-5 text-(--color-primary-vibrant)" />
          <h3 className="text-lg font-bold font-heading text-(--foreground)">{isOwner ? t("myFriends") : t("userFriends", { username })}</h3>
          <Badge variant="outline" className="h-5 px-2 font-bold rounded-full border-(--border)/70 bg-(--accent)/40 text-[10px]">
            {friends.length}
          </Badge>
        </div>

        {/* Filter Input */}
        {friends.length > 0 && (
          <div className="sm:w-64 relative w-full">
            <IconSearch className="start-3 size-3.5 pointer-events-none absolute top-1/2 -translate-y-1/2 text-(--color-grey-vibrant)" />
            <Input type="text" aria-label={t("searchPlaceholder")} placeholder={t("searchPlaceholder")} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="h-8.5 rounded-xl ps-8 text-xs bg-(--background)/80" />
            {searchQuery && (
              <button type="button" onClick={() => setSearchQuery("")} className="end-2 absolute top-1/2 -translate-y-1/2 text-(--color-grey-vibrant) hover:text-(--foreground)">
                <IconX className="size-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Content Grid */}
      {isLoading ? (
        <div className="gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 grid grid-cols-1">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
            <div key={i} className="h-44 animate-pulse rounded-2xl border border-(--border)/40 bg-(--surface)/40" />
          ))}
        </div>
      ) : filteredFriends.length === 0 ? (
        <div className="gap-2 rounded-2xl py-16 flex flex-col items-center justify-center border border-dashed border-(--border)/60 bg-(--surface)/20 text-center">
          <IconUserHeart className="size-10 text-(--color-grey-vibrant)/40" />
          <h4 className="text-sm font-bold font-heading text-(--foreground)">{searchQuery ? t("emptySearchTitle") : isOwner ? t("emptyOwnerTitle") : t("emptyUserTitle", { username })}</h4>
          <p className="max-w-sm text-xs text-(--color-grey-vibrant)">{searchQuery ? t("emptySearchDescription") : isOwner ? t("emptyOwnerDescription") : t("emptyUserDescription")}</p>
        </div>
      ) : (
        <div className="gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 grid grid-cols-1">
          {filteredFriends.map((f) => {
            const profile = getProfileCustomization(f.user.customization)
            const nameToShow = profile.displayName || f.user.username
            const initial = nameToShow.charAt(0).toUpperCase()
            const nameStyle = getDisplayNameStyleCss(profile.displayNameStyle)
            const nameEffect = getDisplayNameEffectClasses(profile.displayNameStyle?.effect)

            const accentColor = profile.accentColor
            const cardAccentStyles = accentColor
              ? ({
                  "--primary": accentColor,
                  "--ring": accentColor,
                } as React.CSSProperties)
              : undefined

            return (
              <div
                key={f.id}
                style={cardAccentStyles}
                className="group rounded-2xl shadow-xs relative flex flex-col overflow-hidden border border-(--border)/70 bg-(--surface)/60 transition-all hover:border-(--color-primary-vibrant)/40 hover:bg-(--surface) hover:shadow-md"
              >
                {/* Banner */}
                <div
                  className="h-20 relative w-full overflow-hidden bg-(--accent)/40"
                  style={{
                    background: profile.bannerUrl ? undefined : accentColor ? `linear-gradient(135deg, ${accentColor}30 0%, var(--card) 100%)` : undefined,
                  }}
                >
                  {profile.bannerUrl && <Image src={profile.bannerUrl} alt={t("bannerAlt")} fill sizes="320px" unoptimized className="object-cover opacity-80 transition-transform duration-300 group-hover:scale-105" />}
                  <div className="inset-0 from-card absolute bg-gradient-to-t via-transparent to-transparent" />

                  {/* Private badge if isOwner */}
                  {isOwner && f.isPrivate && (
                    <div className="end-2 top-2 absolute z-10">
                      <Badge
                        variant="secondary"
                        className="gap-1 px-1.5 py-0.5 font-semibold shadow-2xs backdrop-blur-md rounded-lg border border-(--border)/60 bg-(--background)/85 text-[10px] text-(--color-grey-vibrant)"
                        title={t("privateTooltip")}
                      >
                        <IconEyeOff className="size-3 text-amber-400" />
                        <span>{t("privateBadge")}</span>
                      </Badge>
                    </div>
                  )}
                </div>

                {/* Avatar + Main Details */}
                <div className="-mt-7 px-3.5 pb-3.5 relative flex flex-1 flex-col">
                  <div className="gap-2 flex items-end justify-between">
                    <div className="size-14 relative shrink-0">
                      <div className="relative size-full overflow-hidden rounded-full border-2 border-background bg-(--surface) shadow-md">
                        {profile.avatarUrl ? (
                          <Image src={profile.avatarUrl} alt={nameToShow} fill sizes="56px" unoptimized className="size-full object-cover" />
                        ) : (
                          <div className="text-sm font-black flex size-full items-center justify-center bg-(--color-primary-vibrant)/15 font-heading text-(--color-primary-vibrant) uppercase select-none">{initial}</div>
                        )}
                      </div>
                      {profile.avatarFrame && (
                        <div
                          className="pointer-events-none absolute z-20 select-none"
                          style={{
                            width: "130%",
                            height: "130%",
                            top: "-15%",
                            left: "-15%",
                          }}
                        >
                          <Image src={profile.avatarFrame} alt={t("avatarFrameAlt")} fill sizes="72px" unoptimized className="size-full object-contain" />
                        </div>
                      )}
                    </div>

                    <Link href={`/eleuthia/users/${f.user.id}`} className="mb-1 gap-1 text-xs font-semibold flex items-center text-(--color-primary-vibrant) hover:underline">
                      <span>{t("viewProfile")}</span>
                      <IconArrowRight className="size-3" />
                    </Link>
                  </div>

                  {/* Name + Username */}
                  <div className="mt-2 space-y-1">
                    <div className="gap-1.5 flex flex-wrap items-center">
                      <h4 className={cn("text-sm font-bold max-w-[170px] truncate font-heading", nameEffect)} style={nameStyle}>
                        {nameToShow}
                      </h4>
                      {profile.pronouns && (
                        <Badge variant="secondary" className="h-4 px-1 py-0 font-medium text-[9px]">
                          {profile.pronouns}
                        </Badge>
                      )}
                    </div>

                    <div className="gap-1.5 text-xs flex items-center text-(--color-grey-vibrant)">
                      <span className="font-mono">@{f.user.username}</span>
                    </div>

                    {isOwner && f.nickname && (
                      <div className="gap-1 pt-0.5 flex items-center">
                        <Badge variant="outline" className="h-4.5 gap-1 px-1.5 font-semibold border-(--color-primary-vibrant)/30 bg-(--color-primary-vibrant)/10 text-[10px] text-(--color-primary-vibrant)">
                          <IconPencil className="size-2.5" />
                          <span>{f.nickname}</span>
                        </Badge>
                      </div>
                    )}

                    {profile.statusText && <p className="pt-1 line-clamp-1 text-[11px] text-(--color-grey-vibrant) italic">&ldquo;{profile.statusText}&rdquo;</p>}
                  </div>

                  {/* Badges Strip */}
                  {profile.showcaseBadgeIds && profile.showcaseBadgeIds.length > 0 && (
                    <div className="gap-1 pt-3 mt-auto flex items-center">
                      {profile.showcaseBadgeIds.slice(0, 5).map((id) => {
                        const badge = getBadgeById(id)
                        if (!badge) return null
                        return (
                          <Tooltip key={badge.id} delayDuration={150}>
                            <TooltipTrigger>
                              <button
                                type="button"
                                tabIndex={0}
                                aria-label={badge.name}
                                className="size-5.5 p-0.5 flex cursor-help items-center justify-center rounded-lg border bg-(--surface)/80"
                                style={{
                                  borderColor: `${badge.color}50`,
                                  backgroundColor: `${badge.color}15`,
                                  color: badge.color,
                                }}
                              >
                                {renderBadgeIcon(badge.icon, "size-3")}
                              </button>
                            </TooltipTrigger>
                            <TooltipContent className="px-2 py-1 text-[10px]">{badge.name}</TooltipContent>
                          </Tooltip>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
