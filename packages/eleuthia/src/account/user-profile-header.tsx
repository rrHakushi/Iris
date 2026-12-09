"use client"

import React, { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useSession } from "@/context/session-context"
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Dropdown,
  DropdownContent,
  DropdownItem,
  DropdownSeparator,
  DropdownTrigger,
  Input,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  cn,
} from "@NamelessLiberty/hephaestus"
import { BannerImage } from "@NamelessLiberty/borealis"
import { IconCake, IconMapPin, IconClock, IconWorld, IconSparkles, IconPencil, IconShare, IconCheck, IconCopy, IconLink, IconUserPlus, IconUserCheck, IconTrash, IconSend, IconX } from "@NamelessLiberty/hephaestus/icons"
import { toast } from "sonner"
import { elysia } from "@/lib/elysia"
import { resolveUserId } from "@/lib/user-profile"
import { getDisplayNameStyleCss, getDisplayNameEffectClasses, getBadgeById, type UserProfileCustomization } from "@NamelessLiberty/shared"
import { SocialFaviconIcon, getDomainFromUrl } from "@/components/navigation/settings-tabs/account/profile/social-links-card"
import { renderBadgeIcon } from "@/components/navigation/settings-tabs/account/profile/badge-showcase-card"
import { ProviderIcon } from "@/components/navigation/settings-tabs/account/connections/icons"

export interface UserProfileHeaderProps {
  username: string
  userId?: string
  profile: UserProfileCustomization
  createdAt?: string
  isOwner: boolean
  connections?: any[]
  onEditProfile?: () => void
}

function isValidFrameUrl(url?: string | null): url is string {
  if (!url || typeof url !== "string") return false
  const trimmed = url.trim()
  return trimmed !== "" && trimmed !== "none" && (trimmed.startsWith("/") || trimmed.startsWith("http") || trimmed.startsWith("data:"))
}

export function UserProfileHeader({ username, userId, profile, createdAt, isOwner, connections = [], onEditProfile }: UserProfileHeaderProps): React.JSX.Element {
  const { data: session } = useSession()
  const [copied, setCopied] = useState(false)

  // Friend status state for non-owner viewing
  const [friendStatus, setFriendStatus] = useState<{
    isFriend: boolean
    isPendingIncoming: boolean
    isPendingOutgoing: boolean
    isBlocked: boolean
    isBlockedBy: boolean
    friendId?: string | null
    nickname?: string | null
    requestId?: string | null
  } | null>(null)
  const [isFriendActionLoading, setIsFriendActionLoading] = useState(false)

  // Add friend dialog state
  const [addFriendDialogOpen, setAddFriendDialogOpen] = useState(false)
  const [addFriendMessage, setAddFriendMessage] = useState("")
  const [isSendingRequest, setIsSendingRequest] = useState(false)

  // Edit nickname dialog state
  const [nicknameDialogOpen, setNicknameDialogOpen] = useState(false)
  const [nicknameInput, setNicknameInput] = useState("")
  const [isSavingNickname, setIsSavingNickname] = useState(false)

  const getTargetUserId = React.useCallback(async () => {
    if (userId) return userId
    return await resolveUserId(username)
  }, [userId, username])

  const fetchFriendStatus = React.useCallback(async () => {
    if (isOwner || !session?.user) return
    try {
      const targetId = await getTargetUserId()
      if (!targetId) return
      const res = await elysia.eleuthia.users({ userId: targetId }).friendship.get()
      if (!res.error && res.data?.success) {
        setFriendStatus({
          isFriend: res.data.isFriend,
          isPendingIncoming: res.data.status === "incoming_request",
          isPendingOutgoing: res.data.status === "outgoing_request",
          isBlocked: res.data.isBlocked,
          isBlockedBy: res.data.isBlockedBy,
          requestId: res.data.requestId,
          friendId: res.data.isFriend ? targetId : null,
        })
      }
    } catch {
      // Ignore
    }
  }, [getTargetUserId, isOwner, session?.user])

  React.useEffect(() => {
    fetchFriendStatus()
  }, [fetchFriendStatus])

  const handleSendFriendRequest = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!session?.user) {
      toast.error("Please log in to send a friend request.")
      return
    }
    setIsSendingRequest(true)
    try {
      const targetId = await getTargetUserId()
      if (!targetId) return
      const res = await elysia.eleuthia.friends.requests.post({
        targetUserId: targetId,
        message: addFriendMessage.trim() || undefined,
      })
      if (!res.error && res.data?.success) {
        toast.success(res.data.message || `Friend request sent to @${username}!`)
        setAddFriendDialogOpen(false)
        setAddFriendMessage("")
        fetchFriendStatus()
      } else {
        const errorMsg = (res.error as any)?.value?.message || "Failed to send friend request."
        toast.error(errorMsg)
      }
    } catch {
      toast.error("Failed to send friend request.")
    } finally {
      setIsSendingRequest(false)
    }
  }

  const handleCancelRequest = async () => {
    if (!friendStatus?.requestId) return
    setIsFriendActionLoading(true)
    try {
      const res = await elysia.eleuthia.friends.requests({ requestId: friendStatus.requestId }).decline.post()
      if (!res.error) {
        toast.success("Friend request cancelled.")
        fetchFriendStatus()
      } else {
        toast.error("Failed to cancel request.")
      }
    } catch {
      toast.error("Failed to cancel request.")
    } finally {
      setIsFriendActionLoading(false)
    }
  }

  const handleAcceptRequest = async () => {
    if (!friendStatus?.requestId) return
    setIsFriendActionLoading(true)
    try {
      const res = await elysia.eleuthia.friends.requests({ requestId: friendStatus.requestId }).accept.post()
      if (!res.error) {
        toast.success(res.data?.message || "Friend request accepted!")
        fetchFriendStatus()
      } else {
        toast.error("Failed to accept request.")
      }
    } catch {
      toast.error("Failed to accept request.")
    } finally {
      setIsFriendActionLoading(false)
    }
  }

  const handleRemoveFriend = async () => {
    const targetId = await getTargetUserId()
    if (!targetId) return
    setIsFriendActionLoading(true)
    try {
      const res = await elysia.eleuthia.friends({ friendId: targetId }).delete()
      if (!res.error) {
        toast.success(`Removed @${username} from friends.`)
        fetchFriendStatus()
      } else {
        toast.error("Failed to remove friend.")
      }
    } catch {
      toast.error("Failed to remove friend.")
    } finally {
      setIsFriendActionLoading(false)
    }
  }

  const handleSaveNickname = async () => {
    setNicknameDialogOpen(false)
    toast.success("Nickname updated.")
  }

  const nameToShow = profile.displayName || username
  const initial = nameToShow.charAt(0).toUpperCase()
  const nameStyle = getDisplayNameStyleCss(profile.displayNameStyle)
  const nameEffect = getDisplayNameEffectClasses(profile.displayNameStyle?.effect)
  const hasValidFrame = isValidFrameUrl(profile.avatarFrame)

  const customAccentColor = profile.accentColor

  const formattedJoinDate = createdAt
    ? new Date(createdAt).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
      })
    : null

  // Birthday formatting
  const formattedBirthday = profile.birthday
    ? (() => {
        try {
          const parts = profile.birthday.split("-")
          if (parts.length === 3) {
            const year = parts[0] || "2000"
            const month = parseInt(parts[1] || "1", 10)
            const day = parseInt(parts[2] || "1", 10)
            const dateObj = new Date(parseInt(year, 10), month - 1, day)
            return dateObj.toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
              year: profile.showBirthdayYear ? "numeric" : undefined,
            })
          }
          return profile.birthday
        } catch {
          return profile.birthday
        }
      })()
    : null

  const isBirthdayVisible = Boolean(formattedBirthday) && (profile.privacy?.showBirthday === "public" || (profile.privacy?.showBirthday === "friends" && !isOwner) || isOwner)

  const isLocationVisible = Boolean(profile.location) && (profile.privacy?.showLocation === "public" || (profile.privacy?.showLocation === "friends" && !isOwner) || isOwner)

  const handleShare = async () => {
    try {
      if (typeof window !== "undefined") {
        await navigator.clipboard.writeText(window.location.href)
        setCopied(true)
        toast.success("Profile link copied to clipboard")
        setTimeout(() => setCopied(false), 2000)
      }
    } catch {
      toast.error("Failed to copy profile link")
    }
  }

  return (
    <div className="relative w-full border-b border-(--border)/60 bg-(--surface)/20">
      {/* Full-width Container */}
      <div className="w-full px-4 pt-4 sm:px-6 sm:pt-6 lg:px-8">
        {/* 1. Hero Banner */}
        <div className="relative h-36 w-full overflow-hidden rounded-2xl border border-(--border) bg-(--surface) shadow-md sm:h-48 sm:rounded-3xl md:aspect-[6/1] md:h-auto">
          {profile.bannerUrl ? (
            <BannerImage src={profile.bannerUrl} alt="Profile Banner" />
          ) : (
            <div className="flex size-full items-center justify-end bg-gradient-to-br from-(--surface) via-(--background) to-(--accent)/30 pr-8 select-none">
              <span className="font-heading text-7xl font-black tracking-tighter opacity-15 md:text-8xl">IRIS</span>
            </div>
          )}

          {/* Custom Transparent Banner Overlay Asset */}
          {profile.bannerOverlayUrl && (
            <div className="pointer-events-none absolute inset-0 z-1 select-none">
              <Image src={profile.bannerOverlayUrl} alt="Banner Overlay" fill sizes="100vw" priority unoptimized className="object-cover object-center" />
            </div>
          )}

          {/* Dynamic bottom gradient fade */}
          <div className="pointer-events-none absolute inset-0 z-2 bg-gradient-to-t from-background/70 via-transparent to-transparent" />
        </div>

        {/* 2. Profile Details Bar */}
        <div className="relative z-10 w-full px-1 pb-6 sm:px-2">
          {/* Top Floating Row: Avatar on Left, Action Toolbar on Right */}
          <div className="-mt-10 flex flex-wrap items-end justify-between gap-4 pb-4 sm:-mt-12">
            {/* Avatar + Frame + Status Speech Bubble */}
            <div className="flex items-end gap-3 sm:gap-4">
              <div className="relative size-20 shrink-0 sm:size-24">
                {/* Avatar Circle Container */}
                <div className="relative size-full overflow-hidden rounded-full border-3 border-background bg-(--surface) shadow-2xl ring-1 ring-border/50">
                  {profile.avatarUrl ? (
                    <Image src={profile.avatarUrl} alt={nameToShow} fill sizes="(max-width: 640px) 80px, 96px" priority unoptimized className="size-full object-cover" />
                  ) : (
                    <div className="flex size-full items-center justify-center bg-(--color-primary-vibrant)/15 font-heading text-xl font-black text-(--color-primary-vibrant) uppercase select-none sm:text-2xl">{initial}</div>
                  )}
                </div>

                {/* Avatar Decoration Frame */}
                {hasValidFrame && (
                  <div
                    className="pointer-events-none absolute z-20 select-none"
                    style={{
                      width: "130%",
                      height: "130%",
                      top: "-15%",
                      left: "-15%",
                    }}
                  >
                    <Image src={profile.avatarFrame!} alt="Avatar Frame" fill sizes="(max-width: 640px) 104px, 125px" unoptimized priority className="size-full object-contain" />
                  </div>
                )}
              </div>

              {/* Status text speech bubble */}
              {profile.statusText && (
                <div className="mb-1.5 hidden max-w-sm items-center sm:flex">
                  <div className="flex shrink-0 items-center gap-0.5 pe-1.5 select-none">
                    <span className="size-1 rounded-full bg-border" />
                    <span className="size-1.5 rounded-full bg-border/90" />
                  </div>
                  <div className="rounded-2xl border border-(--border)/70 bg-(--surface)/90 px-3 py-1.5 text-xs font-semibold text-(--foreground) shadow-xs backdrop-blur-md">{profile.statusText}</div>
                </div>
              )}
            </div>

            {/* Action Toolbar on Right */}
            <div className="flex items-center gap-2 pb-1">
              {isOwner ? (
                onEditProfile && (
                  <Button size="s" onClick={onEditProfile} className="cursor-pointer gap-1.5 rounded-xl font-bold shadow-xs transition-all hover:scale-[1.02]">
                    <IconPencil className="size-4" />
                    <span>Edit Profile</span>
                  </Button>
                )
              ) : (
                /* Non-owner: Friend Action Button */
                <>
                  {friendStatus?.isFriend ? (
                    <Dropdown>
                      <DropdownTrigger
                        size="s"
                        variant="secondary"
                        startIcon={<IconUserCheck className="size-4" />}
                      >
                        {friendStatus.nickname ? `Friends (${friendStatus.nickname})` : "Friends"}
                      </DropdownTrigger>
                      <DropdownContent side="bottom" align="end" effect="frost" className="w-44">
                        <DropdownItem
                          onSelect={() => {
                            setNicknameInput(friendStatus.nickname || "")
                            setNicknameDialogOpen(true)
                          }}
                          className="gap-2"
                        >
                          <IconPencil className="size-3.5" />
                          <span>{friendStatus.nickname ? "Edit Nickname" : "Add Nickname"}</span>
                        </DropdownItem>
                        <DropdownSeparator />
                        <DropdownItem variant="destructive" onSelect={handleRemoveFriend} className="gap-2">
                          <IconTrash className="size-3.5" />
                          <span>Remove Friend</span>
                        </DropdownItem>
                      </DropdownContent>
                    </Dropdown>
                  ) : friendStatus?.isPendingOutgoing ? (
                    <Button
                      size="s"
                      variant="outline"
                      disabled={isFriendActionLoading}
                      onClick={handleCancelRequest}
                      startIcon={<IconClock className="size-4" />}
                      className="border-amber-500/30 bg-amber-500/10 font-semibold text-amber-500 hover:bg-amber-500/20"
                    >
                      Request Sent
                    </Button>
                  ) : friendStatus?.isPendingIncoming ? (
                    <div className="flex items-center gap-1.5">
                      <Button size="s" disabled={isFriendActionLoading} onClick={handleAcceptRequest} startIcon={<IconCheck className="size-4" />}>
                        Accept Request
                      </Button>
                    </div>
                  ) : friendStatus?.isBlocked ? (
                    <Badge variant="destructive">Blocked</Badge>
                  ) : (
                    <Button
                      size="s"
                      onClick={() => {
                        if (!session?.user) {
                          toast.error("Please log in to send friend requests.")
                          return
                        }
                        setAddFriendDialogOpen(true)
                      }}
                      className="cursor-pointer gap-1.5 rounded-xl font-bold shadow-xs transition-all hover:scale-[1.02]"
                    >
                      <IconUserPlus className="size-4" />
                      <span>Add Friend</span>
                    </Button>
                  )}
                </>
              )}

              <Button size="s" variant="outline" onClick={handleShare} className="cursor-pointer gap-1.5 rounded-xl border-(--border)/70 bg-(--surface)/60 shadow-2xs backdrop-blur-xs transition-all hover:bg-(--accent)/80">
                {copied ? (
                  <>
                    <IconCheck className="size-4 text-emerald-400" />
                    <span className="text-emerald-400">Copied</span>
                  </>
                ) : (
                  <>
                    <IconShare className="size-4" />
                    <span>Share</span>
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Mobile Status Text */}
          {profile.statusText && (
            <div className="mb-3 sm:hidden">
              <div className="inline-block rounded-xl border border-(--border)/70 bg-(--surface)/90 px-3 py-1 text-xs font-semibold text-(--foreground) shadow-xs backdrop-blur-md">{profile.statusText}</div>
            </div>
          )}

          {/* 2-Column Responsive Information Row */}
          <div className="flex flex-col gap-4 pt-1 lg:flex-row lg:items-end lg:justify-between">
            {/* Left Column: Identity & Metadata Badges */}
            <div className="min-w-0 space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className={cn("font-heading text-2xl font-bold tracking-tight sm:text-3xl", nameEffect)} style={nameStyle}>
                  {nameToShow}
                </h1>

                {profile.pronouns && (
                  <Badge variant="secondary" className="rounded-xl px-2.5 py-0.5 text-xs font-medium">
                    {profile.pronouns}
                  </Badge>
                )}

                <span className="font-mono text-sm font-medium text-(--color-dim-pastel)">@{username}</span>
              </div>

              {/* Quick Metadata Chips */}
              <div className="flex flex-wrap items-center gap-2 text-xs text-(--color-dim-pastel)">
                {isLocationVisible && (
                  <div className="flex items-center gap-1.5 rounded-lg border border-(--border)/50 bg-(--accent)/30 px-2.5 py-1 font-medium">
                    <IconMapPin className="size-3.5 text-emerald-400" />
                    <span>{profile.location}</span>
                  </div>
                )}

                {isBirthdayVisible && (
                  <div className="flex items-center gap-1.5 rounded-lg border border-(--border)/50 bg-(--accent)/30 px-2.5 py-1 font-medium">
                    <IconCake className="size-3.5 text-rose-400" />
                    <span>{formattedBirthday}</span>
                  </div>
                )}

                {profile.timezone && (
                  <div className="flex items-center gap-1.5 rounded-lg border border-(--border)/50 bg-(--accent)/30 px-2.5 py-1 font-medium">
                    <IconClock className="size-3.5 text-indigo-400" />
                    <span>{profile.timezone}</span>
                  </div>
                )}

                {formattedJoinDate && (
                  <div className="flex items-center gap-1.5 rounded-lg border border-(--border)/50 bg-(--accent)/30 px-2.5 py-1 font-medium">
                    <span className="size-1.5 rounded-full bg-(--color-primary-vibrant)/70" />
                    <span>Joined {formattedJoinDate}</span>
                  </div>
                )}

                {profile.website && (
                  <a
                    href={profile.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 rounded-lg border border-(--color-primary-vibrant)/25 bg-(--color-primary-vibrant)/5 px-2.5 py-1 font-medium text-(--color-primary-vibrant) transition-colors hover:bg-(--color-primary-vibrant)/10"
                  >
                    <IconWorld className="size-3.5" />
                    <span className="max-w-[180px] truncate">{profile.website.replace(/^https?:\/\//, "")}</span>
                  </a>
                )}
              </div>

              {/* Showcased Badges Strip (Up to 10 badges) */}
              {profile.showcaseBadgeIds && profile.showcaseBadgeIds.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  {profile.showcaseBadgeIds.slice(0, 10).map((id) => {
                    const badge = getBadgeById(id)
                    if (!badge) return null
                    return (
                      <Tooltip key={badge.id} delayDuration={150}>
                        <TooltipTrigger>
                          <button
                            type="button"
                            tabIndex={0}
                            aria-label={badge.name}
                            className="group relative flex size-7.5 shrink-0 cursor-help items-center justify-center rounded-xl border bg-(--surface)/80 shadow-2xs backdrop-blur-xs transition-all duration-200 hover:scale-110 focus-visible:ring-2 focus-visible:ring-(--color-primary-vibrant)/50 focus-visible:outline-none"
                            style={{
                              borderColor: `${badge.color}60`,
                              backgroundColor: `${badge.color}15`,
                              color: badge.color,
                            }}
                          >
                            {renderBadgeIcon(badge.icon, "size-4")}
                          </button>
                        </TooltipTrigger>
                        <TooltipContent effect="frost" className="flex flex-col items-start gap-0.5 px-2.5 py-1.5 text-start">
                          <div className="flex items-center gap-1.5">
                            <span className="size-2 rounded-full" style={{ backgroundColor: badge.color }} />
                            <span className="text-xs font-bold text-(--foreground)">{badge.name}</span>
                          </div>
                          <span className="text-[11px] text-(--color-dim-pastel)">{badge.description}</span>
                        </TooltipContent>
                      </Tooltip>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Right Column: Social Links & Connected Services */}
            <div className="flex flex-col items-start gap-2.5 lg:items-end">
              {/* Social Links Pill Bar */}
              {profile.socialLinks && profile.socialLinks.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                  {profile.socialLinks.map((link, idx) => (
                    <a
                      key={idx}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 rounded-xl border border-(--border)/60 bg-(--surface)/80 px-3 py-1.5 text-xs font-semibold text-(--foreground) shadow-2xs backdrop-blur-xs transition-all hover:border-(--color-primary-vibrant)/40 hover:bg-(--color-primary-vibrant)/5 hover:text-(--color-primary-vibrant)"
                    >
                      <SocialFaviconIcon url={link.url} className="size-3.5" />
                      <span className="max-w-[130px] truncate">{link.label || getDomainFromUrl(link.url)}</span>
                    </a>
                  ))}
                </div>
              )}

              {/* Connected Services Quick Preview */}
              {connections && connections.length > 0 && (
                <div className="flex items-center gap-1.5 rounded-xl border border-(--border)/40 bg-(--accent)/20 px-2.5 py-1 text-xs text-(--color-dim-pastel)">
                  <span className="me-1 shrink-0 text-[11px] font-medium">Connected:</span>
                  <div className="flex max-w-[270px] scrollbar-none items-center gap-1.5 overflow-x-auto py-0.5">
                    {connections.map((conn) => {
                      const content = (
                        <div
                          title={`${conn.provider}: ${conn.displayName || "Account"}`}
                          className="flex size-6 shrink-0 items-center justify-center rounded-lg border border-(--border)/50 bg-(--surface) p-0.5 shadow-2xs transition-all hover:scale-110 hover:border-(--color-primary-vibrant)/50"
                        >
                          <ProviderIcon provider={conn.provider} iconUrl={conn.iconUrl} className="size-3.5" />
                        </div>
                      )

                      return conn.profileUrl ? (
                        <a key={conn.id} href={conn.profileUrl} target="_blank" rel="noopener noreferrer" className="shrink-0 cursor-pointer">
                          {content}
                        </a>
                      ) : (
                        <div key={conn.id} className="shrink-0">
                          {content}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. ADD FRIEND DIALOG                                                      */}
      {/* ========================================================================= */}
      <Dialog open={addFriendDialogOpen} onOpenChange={setAddFriendDialogOpen}>
        <DialogContent size="m" borderRadius="xl" className="p-6">
          <DialogHeader>
            <DialogTitle>Add Friend</DialogTitle>
            <DialogDescription>
              Send a friend request to @{username} ({nameToShow}).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSendFriendRequest} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label className="font-semibold text-(--foreground)">Optional Message</label>
                <span className="font-mono text-[10px] text-(--color-dim-pastel)">{addFriendMessage.length}/50</span>
              </div>
              <Input
                type="text"
                aria-label="Optional Message"
                maxLength={50}
                placeholder="Say hello (max 50 chars)..."
                value={addFriendMessage}
                onChange={(e) => setAddFriendMessage(e.target.value.slice(0, 50))}
                className="text-xs"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="s" onClick={() => setAddFriendDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="s" loading={isSendingRequest} loadingText="Sending..." startIcon={<IconSend className="size-3.5" />}>
                Send Request
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ========================================================================= */}
      {/* 4. EDIT NICKNAME DIALOG                                                   */}
      {/* ========================================================================= */}
      <Dialog open={nicknameDialogOpen} onOpenChange={setNicknameDialogOpen}>
        <DialogContent size="m" borderRadius="xl" className="p-6">
          <DialogHeader>
            <DialogTitle>Friend Nickname</DialogTitle>
            <DialogDescription>Assign a private custom nickname for @{username}. Only you will see this.</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <Input type="text" aria-label="Friend Nickname" maxLength={30} placeholder="e.g. Bestie, Anime Buddy" value={nicknameInput} onChange={(e) => setNicknameInput(e.target.value)} className="text-xs" />

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="s" onClick={() => setNicknameDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="button" size="s" loading={isSavingNickname} onClick={handleSaveNickname}>
                Save Nickname
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
