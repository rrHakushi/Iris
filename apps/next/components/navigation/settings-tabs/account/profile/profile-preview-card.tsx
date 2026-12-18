"use client"

import { useRouter } from "next/navigation"

import React from "react"
import Image from "next/image"
import { useTranslations } from "next-intl"
import { Avatar, AvatarFallback, AvatarImage, Badge, Markdown, Popover, PopoverTrigger, PopoverContent, Tooltip, TooltipTrigger, TooltipContent, cn } from "@NamelessLiberty/hephaestus"
import { IconCrown, IconSparkles, IconExternalLink, IconQuote } from "@NamelessLiberty/hephaestus/icons"
import { getDisplayNameStyleCss, getDisplayNameEffectClasses, getBadgeById, type UserProfileCustomization } from "@NamelessLiberty/shared"
import { IrisSidebarUserCard } from "../../../iris-sidebar-user-card"
import { UserPreviewModal } from "../../../user-preview-modal"
import { SocialFaviconIcon, getDomainFromUrl } from "./social-links-card"
import { renderBadgeIcon } from "./badge-showcase-card"

export interface ProfilePreviewCardProps {
  profile: UserProfileCustomization
  username: string
  userId?: string
  email?: string
  className?: string
  variant?: "preview" | "popover"
  isOwner?: boolean
  onOpenPreviewModal?: () => void
}

function isValidFrameUrl(url?: string | null): url is string {
  if (!url || typeof url !== "string") return false
  const trimmed = url.trim()
  return trimmed !== "" && trimmed !== "none" && (trimmed.startsWith("/") || trimmed.startsWith("http") || trimmed.startsWith("data:") || trimmed.startsWith("blob:"))
}

export function ProfilePreviewCard({ profile, username, userId, email, className, variant = "preview", isOwner = false, onOpenPreviewModal }: ProfilePreviewCardProps): React.JSX.Element {
  const tUi = useTranslations("navigation.settings.account.profile")
  const t = useTranslations("navigation.settings.account.profile")
  const nameToShow = profile.displayName || username || "Display Name"
  const initial = nameToShow.charAt(0).toUpperCase()

  const nameStyle = getDisplayNameStyleCss(profile.displayNameStyle)
  const nameEffect = getDisplayNameEffectClasses(profile.displayNameStyle?.effect)
  const hasValidFrame = isValidFrameUrl(profile.avatarFrame)
  const isPopover = variant === "popover"
  const [internalPreviewModalOpen, setInternalPreviewModalOpen] = React.useState(false)

  const handleOpenPreviewModal = () => {
    if (onOpenPreviewModal) {
      onOpenPreviewModal()
    } else {
      setInternalPreviewModalOpen(true)
    }
  }

  const spotlight = profile.pinnedSpotlight
  const showcaseBadgeIds = profile.showcaseBadgeIds || []

  return (
    <div
      className={cn(
        "isolate flex w-[340px] max-w-full flex-col overflow-hidden transition-all duration-300",
        isPopover
          ? "shadow-2xl ring-white/10 backdrop-blur-2xl rounded-[24px] border border-border/80 bg-(--surface)/95 text-foreground ring-1 select-none"
          : "rounded-2xl backdrop-blur-xl border border-border/60 bg-(--surface)/80 shadow-md",
        className
      )}
    >
      {/* Header bar (Only shown in settings preview mode) */}
      {!isPopover && (
        <div className="px-4 py-3 flex items-center justify-between border-b border-border/50 bg-(--accent)/20">
          <span className="text-xs font-bold text-foreground">{t("preview")}</span>
          {profile.accentColor && (
            <div className="gap-1.5 flex items-center">
              <span className="size-2.5 border-white/40 shadow-xs rounded-full border" style={{ backgroundColor: profile.accentColor }} />
              <span className="font-mono text-[10px] text-(--color-grey-vibrant) uppercase">{profile.accentColor}</span>
            </div>
          )}
        </div>
      )}

      {/* Main Preview Container */}
      <div className={cn(isPopover ? "p-0" : "space-y-4 p-4")}>
        {/* 1. Full Profile Card View */}
        <div className={cn("relative flex min-h-[410px] flex-col overflow-hidden bg-(--surface)", isPopover ? "rounded-none border-0 shadow-none" : "rounded-2xl border border-border/60 shadow-sm")}>
          {/* Banner Header: Fixed aspect 16:5.5 matching cropper modal */}
          <div className="from-primary/30 via-primary/10 relative min-h-[90px] w-full overflow-hidden bg-linear-to-r to-(--accent)/50" style={{ aspectRatio: "16 / 5.5" }}>
            {profile.bannerUrl ? (
              <Image src={profile.bannerUrl} alt={t("profileBannerAlt")} fill sizes="(max-width: 768px) 100vw, 340px" unoptimized className="object-cover" />
            ) : (
              <div className="from-primary/20 to-primary/5 pr-4 flex size-full items-center justify-end bg-linear-to-br via-background text-primary-vibrant/10 select-none">
                <span className="text-6xl font-black tracking-tighter opacity-20">IRIS</span>
              </div>
            )}

            {/* Custom Transparent Banner Overlay Asset */}
            {profile.bannerOverlayUrl && (
              <div className="inset-0 pointer-events-none absolute z-1 select-none">
                <Image src={profile.bannerOverlayUrl} alt={t("bannerOverlayAlt")} fill sizes="(max-width: 768px) 100vw, 340px" unoptimized className="object-cover" />
              </div>
            )}

            {/* Dark subtle gradient overlay */}
            <div className="inset-0 pointer-events-none absolute bg-linear-to-t from-(--surface) via-(--surface)/20 to-transparent" />
          </div>

          {/* Profile Avatar & Info section */}
          <div className="px-4 pt-0 pb-4 relative flex flex-1 flex-col">
            {/* Floating Avatar with Frame and Status Speech Bubble */}
            <div className="-mt-8 mb-2 gap-2 flex items-end justify-between">
              <div className="min-w-0 gap-2.5 flex items-end">
                {/* Clickable Avatar opening UserPreviewModal */}
                <button
                  type="button"
                  onClick={handleOpenPreviewModal}
                  className="group size-16 relative shrink-0 cursor-pointer items-center justify-center rounded-full transition-transform hover:scale-105 focus:outline-hidden active:scale-95"
                  title={`View ${nameToShow}'s preview`}
                >
                  <Avatar className="size-full border-2 border-(--surface) bg-background shadow-md">
                    {profile.avatarUrl ? <AvatarImage src={profile.avatarUrl} alt={nameToShow} /> : null}
                    <AvatarFallback className="text-base font-black bg-primary-vibrant/15 text-primary-vibrant uppercase">{initial}</AvatarFallback>
                  </Avatar>
                  {hasValidFrame && (
                    <div
                      className="pointer-events-none absolute z-10 select-none"
                      style={{
                        width: "130%",
                        height: "130%",
                        top: "-15%",
                        left: "-15%",
                      }}
                    >
                      <Image src={profile.avatarFrame!} alt={t("avatarFrameAlt")} fill sizes="84px" unoptimized loading="eager" priority className="size-full object-contain" />
                    </div>
                  )}
                </button>

                {/* Status Message Speech Bubble */}
                {profile.statusText && (
                  <div className="mb-2.5 min-w-0 relative flex max-w-[210px] flex-1 items-center">
                    <div className="gap-0.5 pe-1 flex shrink-0 items-center select-none">
                      <span className="size-1 rounded-full bg-border/80" />
                      <span className="size-1.5 rounded-full bg-border/90" />
                    </div>
                    <div className="rounded-2xl bg-secondary/90 px-3 py-1.5 text-xs leading-snug font-semibold shadow-xs backdrop-blur-xs line-clamp-2 border border-border/70 break-words text-foreground" title={profile.statusText}>
                      {profile.statusText}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Display Name & Username & Pronouns */}
            <div className="space-y-0.5">
              <div className="gap-2 flex items-center">
                <button
                  type="button"
                  onClick={handleOpenPreviewModal}
                  className={cn("text-base font-bold tracking-tight cursor-pointer truncate text-start transition-all duration-200 hover:underline focus:outline-hidden", nameEffect)}
                  style={nameStyle}
                >
                  {nameToShow}
                </button>
                {profile.pronouns && <span className="px-1.5 py-0.5 font-medium shrink-0 rounded-md bg-(--accent)/40 text-[10px] text-(--color-grey-vibrant)">{profile.pronouns}</span>}
              </div>

              <button type="button" onClick={handleOpenPreviewModal} className="text-xs font-medium cursor-pointer text-start text-(--color-grey-vibrant)/80 hover:underline focus:outline-hidden">
                @{username}
              </button>

              {/* Showcased Badges Strip (Up to 10 badges) */}
              {showcaseBadgeIds.length > 0 && (
                <div className="gap-1.5 pt-2 flex flex-wrap items-center">
                  {showcaseBadgeIds.slice(0, 10).map((id) => {
                    const badge = getBadgeById(id)
                    if (!badge) return null
                    return (
                      <Tooltip key={badge.id} delayDuration={150}>
                        <TooltipTrigger>
                          <button
                            type="button"
                            tabIndex={0}
                            aria-label={badge.name}
                            className="group size-6.5 shadow-2xs backdrop-blur-xs focus-visible:ring-primary/50 relative flex shrink-0 cursor-help items-center justify-center rounded-lg border bg-(--surface)/80 transition-all hover:scale-110 focus-visible:ring-2 focus-visible:outline-none"
                            style={{
                              borderColor: `${badge.color}60`,
                              backgroundColor: `${badge.color}15`,
                              color: badge.color,
                            }}
                          >
                            {renderBadgeIcon(badge.icon, "size-3.5")}
                          </button>
                        </TooltipTrigger>
                        <TooltipContent className="gap-0.5 flex flex-col text-start">
                          <div className="gap-1.5 flex items-center">
                            <span className="size-2 rounded-full" style={{ backgroundColor: badge.color }} />
                            <span className="text-xs font-bold">{badge.name}</span>
                          </div>
                          <span className="text-[11px] text-(--color-grey-vibrant)">{badge.description}</span>
                        </TooltipContent>
                      </Tooltip>
                    )
                  })}
                </div>
              )}

              {/* List Owner Badge if applicable */}
              {isOwner && (
                <div className="gap-1.5 pt-1 flex flex-wrap items-center">
                  <Badge variant="outline" className="border-amber-500/40 bg-amber-500/10 text-amber-400">
                    <IconCrown className="size-2.5" />
                    <span>{t("listOwner")}</span>
                  </Badge>
                </div>
              )}
            </div>

            {/* Social Links Row with Favicons */}
            {profile.socialLinks && profile.socialLinks.length > 0 && (
              <div className="mt-3 gap-1.5 pt-2.5 flex flex-wrap items-center border-t border-border/40">
                {profile.socialLinks.map((link, idx) => (
                  <a
                    key={idx}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="gap-1.5 px-2 py-1 font-medium hover:border-primary/40 flex items-center rounded-lg border border-border/60 bg-(--accent)/20 text-[11px] text-foreground transition-all hover:bg-(--accent)/50"
                  >
                    <SocialFaviconIcon url={link.url} className="size-3" />
                    <span className="max-w-[120px] truncate">{link.label || getDomainFromUrl(link.url)}</span>
                  </a>
                ))}
              </div>
            )}

            {/* Spotlight Showcase Preview */}
            {spotlight && (spotlight.title || spotlight.customNote) && (
              <div className="mt-3 rounded-xl border-primary/30 p-2.5 border bg-primary-vibrant/5">
                <div className="gap-1 pb-1 font-bold flex items-center justify-between text-[10px] text-primary-vibrant uppercase">
                  <span className="gap-1 flex items-center">
                    <IconSparkles className="size-3 text-primary-vibrant" />
                    {tUi("spotlight")}
                  </span>
                  {spotlight.mediaType && <Badge variant="secondary">{spotlight.mediaType}</Badge>}
                </div>

                <div className="gap-2.5 flex items-center">
                  {spotlight.imageUrl && (
                    <div className="size-10 shadow-2xs relative shrink-0 overflow-hidden rounded-lg border border-border/60 bg-(--accent)/40">
                      <Image src={spotlight.imageUrl} alt={spotlight.title || "Spotlight item"} fill sizes="40px" unoptimized className="object-cover" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    {spotlight.title && <h6 className="text-xs font-bold truncate font-heading text-foreground">{spotlight.title}</h6>}
                    {spotlight.subtitle && <p className="truncate text-[10px] text-(--color-grey-vibrant)">{spotlight.subtitle}</p>}
                    {spotlight.customNote && <p className="mt-0.5 line-clamp-1 text-[10px] text-primary-vibrant/80 italic">&ldquo;{spotlight.customNote}&rdquo;</p>}
                  </div>
                </div>
              </div>
            )}

            {/* Bio Section */}
            <div className="mt-3 pt-2.5 flex flex-1 flex-col border-t border-border/40">
              <div className="mb-1 font-bold tracking-wider text-[10px] text-(--color-grey-vibrant) uppercase">{t("aboutMe")}</div>
              <div className="max-h-36 rounded-xl p-2.5 text-xs leading-relaxed min-h-[80px] flex-1 overflow-y-auto border border-border/30 bg-(--accent)/20">
                <Markdown content={profile.bio} size="xs" emptyText={t("noBio")} />
              </div>
            </div>
          </div>
        </div>

        {/* 2. Nameplate Preview View (Only shown in settings preview mode) */}
        {!isPopover && (
          <div className="space-y-2 pt-2 border-t border-border/40">
            <div className="px-0.5 font-bold tracking-wider text-[10px] text-(--color-grey-vibrant) uppercase">{t("nameplatePreview")}</div>
            <IrisSidebarUserCard
              nameplateUrl={profile.nameplateUrl || profile.sidebarBannerUrl}
              avatarUrl={profile.avatarUrl}
              avatarFrame={profile.avatarFrame}
              displayName={profile.displayName}
              displayNameStyle={profile.displayNameStyle}
              statusText={profile.statusText}
              username={username}
              email={email}
              showEmail
              showChevrons
              className="shadow-xs border-border/60"
            />
          </div>
        )}
      </div>

      {/* User Preview Modal (Only rendered when not handled by external callback) */}
      {!onOpenPreviewModal && <UserPreviewModal open={internalPreviewModalOpen} onOpenChange={setInternalPreviewModalOpen} username={username} userId={userId} profile={profile} />}
    </div>
  )
}

export interface UserProfilePopoverProps {
  profile: UserProfileCustomization
  username: string
  userId?: string
  email?: string
  isOwner?: boolean
  children: React.ReactNode
  placement?: any
  openOnHover?: boolean
  className?: string
  style?: React.CSSProperties
}

export function UserProfilePopover({ profile, username, userId, email, isOwner, children, placement = "right top", openOnHover = false, className, style }: UserProfilePopoverProps): React.JSX.Element {
  const router = useRouter()
  const [isPreviewModalOpen, setIsPreviewModalOpen] = React.useState(false)
  const [isHoverOpen, setIsHoverOpen] = React.useState(false)
  const [isClickOpen, setIsClickOpen] = React.useState(false)
  const openTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const closeTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  const clearHoverTimers = React.useCallback(() => {
    if (openTimerRef.current) {
      clearTimeout(openTimerRef.current)
      openTimerRef.current = null
    }
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
  }, [])

  React.useEffect(() => {
    return () => {
      clearHoverTimers()
    }
  }, [clearHoverTimers])

  const handleMouseEnter = React.useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
    if (isHoverOpen || openTimerRef.current) return
    openTimerRef.current = setTimeout(() => {
      openTimerRef.current = null
      setIsHoverOpen(true)
    }, 150)
  }, [isHoverOpen])

  const handleMouseLeave = React.useCallback(() => {
    if (openTimerRef.current) {
      clearTimeout(openTimerRef.current)
      openTimerRef.current = null
    }
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
    }
    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null
      setIsHoverOpen(false)
    }, 180)
  }, [])

  const side = (typeof placement === "string" ? placement.split(" ")[0] : "right") as "top" | "right" | "bottom" | "left"
  const popoverClassName = "w-[340px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-[24px] border border-border/80 bg-(--surface)/95 p-0 text-foreground shadow-2xl ring-1 ring-white/10 backdrop-blur-2xl outline-none"

  return (
    <>
      {openOnHover ? (
        <Popover
          open={isHoverOpen}
          onOpenChange={(open) => {
            clearHoverTimers()
            setIsHoverOpen(open)
          }}
        >
          <PopoverTrigger
            variant="ghost"
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            onClick={(e) => {
              if (userId) {
                e.preventDefault()
                clearHoverTimers()
                setIsHoverOpen(false)
                router.push(`/eleuthia/users/${encodeURIComponent(userId)}`)
              }
            }}
            className={cn("p-0 font-normal h-auto cursor-pointer border-0 bg-transparent text-start outline-none", className)}
            style={style}
          >
            {children}
          </PopoverTrigger>
          <PopoverContent side={side} align="start" offset={8} className={popoverClassName}>
            <div onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave} aria-label={`${username}'s profile`} className="outline-none">
              <ProfilePreviewCard
                profile={profile}
                username={username}
                userId={userId}
                email={email}
                isOwner={isOwner}
                variant="popover"
                className="border-0 bg-transparent shadow-none"
                onOpenPreviewModal={() => {
                  clearHoverTimers()
                  setIsHoverOpen(false)
                  setIsPreviewModalOpen(true)
                }}
              />
            </div>
          </PopoverContent>
        </Popover>
      ) : (
        <Popover open={isClickOpen} onOpenChange={setIsClickOpen}>
          <PopoverTrigger variant="ghost" className={cn("p-0 font-normal h-auto cursor-pointer border-0 bg-transparent text-start outline-none", className)} style={style}>
            {children}
          </PopoverTrigger>
          <PopoverContent side={side} align="start" offset={8} className={popoverClassName}>
            <div aria-label={`${username}'s profile`} className="outline-none">
              <ProfilePreviewCard
                profile={profile}
                username={username}
                userId={userId}
                email={email}
                isOwner={isOwner}
                variant="popover"
                className="border-0 bg-transparent shadow-none"
                onOpenPreviewModal={() => {
                  setIsClickOpen(false)
                  setIsPreviewModalOpen(true)
                }}
              />
            </div>
          </PopoverContent>
        </Popover>
      )}

      <UserPreviewModal open={isPreviewModalOpen} onOpenChange={setIsPreviewModalOpen} username={username} userId={userId} profile={profile} />
    </>
  )
}
