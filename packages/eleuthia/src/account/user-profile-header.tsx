"use client"

import React, { useState } from "react"
import { useTranslations } from "next-intl"
import Image from "next/image"
import Link from "next/link"
import { useSession } from "@NamelessLiberty/eleuthia/context/session-context"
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
  ProfileBanner,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  cn,
  toast,
} from "@NamelessLiberty/hephaestus"
import { IconCake, IconMapPin, IconClock, IconWorld, IconSparkles, IconPencil, IconShare, IconCheck, IconCopy, IconLink, IconUserPlus, IconUserCheck, IconTrash, IconSend, IconX } from "@NamelessLiberty/hephaestus/icons"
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
  const t = useTranslations("eleuthia.profile.header")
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
      toast.error(t("loginToAddFriend"))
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
        toast.success(res.data.message || t("friendRequestSent", { username }))
        setAddFriendDialogOpen(false)
        setAddFriendMessage("")
        fetchFriendStatus()
      } else {
        const errorMsg = (res.error as any)?.value?.message || t("friendRequestFailed")
        toast.error(errorMsg)
      }
    } catch {
      toast.error(t("friendRequestFailed"))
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
        toast.success(t("friendRequestCancelled"))
        fetchFriendStatus()
      } else {
        toast.error(t("friendRequestCancelFailed"))
      }
    } catch {
      toast.error(t("friendRequestCancelFailed"))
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
        toast.success(res.data?.message || t("friendRequestAccepted"))
        fetchFriendStatus()
      } else {
        toast.error(t("friendRequestAcceptFailed"))
      }
    } catch {
      toast.error(t("friendRequestAcceptFailed"))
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
        toast.success(t("friendRemoved", { username }))
        fetchFriendStatus()
      } else {
        toast.error(t("friendRemoveFailed"))
      }
    } catch {
      toast.error(t("friendRemoveFailed"))
    } finally {
      setIsFriendActionLoading(false)
    }
  }

  const handleSaveNickname = async () => {
    setNicknameDialogOpen(false)
    toast.success(t("nicknameUpdated"))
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
        toast.success(t("profileLinkCopied"))
        setTimeout(() => setCopied(false), 2000)
      }
    } catch {
      toast.error(t("profileLinkCopyFailed"))
    }
  }

  return (
    <div className="relative w-full">
      <ProfileBanner
        bannerUrl={profile.bannerUrl}
        bannerOverlayUrl={profile.bannerOverlayUrl}
        avatarUrl={profile.avatarUrl}
        avatarFrame={profile.avatarFrame}
        displayName={nameToShow}
        username={username}
        nameStyle={nameStyle}
        nameClassName={nameEffect}
        pronouns={profile.pronouns}
        statusText={profile.statusText}
        actions={
          <>
            {isOwner ? (
              onEditProfile && (
                <Button
                  size="s"
                  iconOnly
                  onClick={onEditProfile}
                  aria-label={t("editProfile")}
                  title={t("editProfile")}
                  className="cursor-pointer rounded-xl shadow-md backdrop-blur-md"
                >
                  <IconPencil className="size-4" />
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
                      {friendStatus.nickname ? t("friendsWithNickname", { nickname: friendStatus.nickname }) : t("friends")}
                    </DropdownTrigger>
                    <DropdownContent side="bottom" align="end" className="w-44">
                      <DropdownItem
                        onSelect={() => {
                          setNicknameInput(friendStatus.nickname || "")
                          setNicknameDialogOpen(true)
                        }}
                        className="gap-2"
                      >
                        <IconPencil className="size-3.5" />
                        <span>{friendStatus.nickname ? t("editNickname") : t("addNickname")}</span>
                      </DropdownItem>
                      <DropdownSeparator />
                      <DropdownItem variant="destructive" onSelect={handleRemoveFriend} className="gap-2">
                        <IconTrash className="size-3.5" />
                        <span>{t("removeFriend")}</span>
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
                    {t("requestSent")}
                  </Button>
                ) : friendStatus?.isPendingIncoming ? (
                  <div className="flex items-center gap-1.5">
                    <Button size="s" disabled={isFriendActionLoading} onClick={handleAcceptRequest} startIcon={<IconCheck className="size-4" />}>
                      {t("acceptRequest")}
                    </Button>
                  </div>
                ) : friendStatus?.isBlocked ? (
                  <Badge variant="destructive">{t("blocked")}</Badge>
                ) : (
                  <Button
                    size="s"
                    onClick={() => {
                      if (!session?.user) {
                        toast.error(t("loginToAddFriend"))
                        return
                      }
                      setAddFriendDialogOpen(true)
                    }}
                    className="cursor-pointer gap-1.5 rounded-xl font-bold shadow-xs transition-all hover:scale-[1.02]"
                  >
                    <IconUserPlus className="size-4" />
                    <span>{t("addFriend")}</span>
                  </Button>
                )}
              </>
            )}

            <Button
              size="s"
              variant="outline"
              iconOnly
              onClick={handleShare}
              aria-label={t("shareProfile")}
              title={t("shareProfile")}
              className="cursor-pointer rounded-xl border-(--border)/70 bg-(--surface)/75 shadow-md backdrop-blur-md hover:bg-(--accent)/85"
            >
              {copied ? <IconCheck className="size-4 text-emerald-400" /> : <IconShare className="size-4" />}
            </Button>
          </>
        }
        rightContent={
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
              <div className="flex items-center gap-1.5 rounded-xl border border-(--border)/40 bg-(--accent)/20 px-2.5 py-1 text-xs text-(--color-grey-vibrant)">
                <span className="me-1 shrink-0 text-[11px] font-medium">{t("connectedLabel")}</span>
                <div className="flex max-w-[270px] scrollbar-none items-center gap-1.5 overflow-x-auto py-0.5">
                  {connections.map((conn) => {
                    const content = (
                      <div
                        title={`${conn.provider}: ${conn.displayName || t("accountFallback")}`}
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
        }
      >
        {/* Quick Metadata Chips */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-(--color-grey-vibrant)">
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
              <span>{t("joinedDate", { date: formattedJoinDate })}</span>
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
                  <TooltipContent className="flex flex-col items-start gap-0.5 px-2.5 py-1.5 text-start">
                    <div className="flex items-center gap-1.5">
                      <span className="size-2 rounded-full" style={{ backgroundColor: badge.color }} />
                      <span className="text-xs font-bold text-(--foreground)">{badge.name}</span>
                    </div>
                    <span className="text-[11px] text-(--color-grey-vibrant)">{badge.description}</span>
                  </TooltipContent>
                </Tooltip>
              )
            })}
          </div>
        )}
      </ProfileBanner>

      {/* ========================================================================= */}
      {/* 3. ADD FRIEND DIALOG                                                      */}
      {/* ========================================================================= */}
      <Dialog open={addFriendDialogOpen} onOpenChange={setAddFriendDialogOpen}>
        <DialogContent size="m" className="p-6">
          <DialogHeader>
            <DialogTitle>{t("addFriendDialogTitle")}</DialogTitle>
            <DialogDescription>
              {t("addFriendDialogDesc", { username, displayName: nameToShow })}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSendFriendRequest} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label className="font-semibold text-(--foreground)">{t("optionalMessage")}</label>
                <span className="font-mono text-[10px] text-(--color-grey-vibrant)">{addFriendMessage.length}/50</span>
              </div>
              <Input
                type="text"
                aria-label={t("optionalMessage")}
                maxLength={50}
                placeholder={t("optionalMessagePlaceholder")}
                value={addFriendMessage}
                onChange={(e) => setAddFriendMessage(e.target.value.slice(0, 50))}
                className="text-xs"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="s" onClick={() => setAddFriendDialogOpen(false)}>
                {t("cancel")}
              </Button>
              <Button type="submit" size="s" loading={isSendingRequest} loadingText={t("sending")} startIcon={<IconSend className="size-3.5" />}>
                {t("sendRequest")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ========================================================================= */}
      {/* 4. EDIT NICKNAME DIALOG                                                   */}
      {/* ========================================================================= */}
      <Dialog open={nicknameDialogOpen} onOpenChange={setNicknameDialogOpen}>
        <DialogContent size="m" className="p-6">
          <DialogHeader>
            <DialogTitle>{t("nicknameDialogTitle")}</DialogTitle>
            <DialogDescription>{t("nicknameDialogDesc", { username })}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <Input type="text" aria-label={t("nicknameDialogTitle")} maxLength={30} placeholder={t("nicknamePlaceholder")} value={nicknameInput} onChange={(e) => setNicknameInput(e.target.value)} className="text-xs" />

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="s" onClick={() => setNicknameDialogOpen(false)}>
                {t("cancel")}
              </Button>
              <Button type="button" size="s" loading={isSavingNickname} onClick={handleSaveNickname}>
                {t("saveNickname")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
