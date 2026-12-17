"use client"

import React, { useState, useEffect, useCallback } from "react"
import { useSession } from "@NamelessLiberty/eleuthia/context/session-context"
import { IconHeart } from "@NamelessLiberty/hephaestus/icons"
import { Button, Tooltip, TooltipContent, TooltipTrigger, cn, toast } from "@NamelessLiberty/hephaestus"
import { elysia } from "@/lib/elysia"
import { useUser } from "@NamelessLiberty/eleuthia/context/user-context"

export type FavoriteType = "ANIME" | "MANGA" | "MOVIE" | "TV" | "GAME" | "BOOK" | "MUSIC" | "OTHER" | "CHARACTER" | "PERSON" | "STUDIO" | "USER"

export interface FavoriteButtonProps {
  targetId: number
  type: FavoriteType
  title?: string
  variant?: "primary" | "secondary" | "outline" | "ghost"
  size?: "primary" | "sm" | "xs" | "icon" | "icon-sm"
  showLabel?: boolean
  className?: string
}

// Module-level deduplication cache and in-flight request tracker
const favoriteStatusCache = new Map<string, { isFavorited: boolean; timestamp: number }>()
const favoriteInFlight = new Map<string, Promise<boolean>>()
const CACHE_TTL_MS = 60_000

function toFavoriteCategory(type: FavoriteType | string): string {
  const lower = type.toLowerCase()
  if (lower === "music") return "music_album"
  return lower
}

export async function fetchFavoriteStatusDeduplicated(username: string, type: string, targetId: number): Promise<boolean> {
  const category = toFavoriteCategory(type)
  const fetchKey = `${username}:${category}:${targetId}`

  const cached = favoriteStatusCache.get(fetchKey)
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.isFavorited
  }

  const inFlight = favoriteInFlight.get(fetchKey)
  if (inFlight) {
    return inFlight
  }

  const promise = (async () => {
    try {
      const { data, error } = await elysia.eleuthia.favorites({ category })({ targetId }).get()

      const isFav = !error && Boolean(data?.isFavorite)
      favoriteStatusCache.set(fetchKey, {
        isFavorited: isFav,
        timestamp: Date.now(),
      })
      return isFav
    } catch {
      return false
    } finally {
      favoriteInFlight.delete(fetchKey)
    }
  })()

  favoriteInFlight.set(fetchKey, promise)
  return promise
}

export function updateFavoriteCache(username: string, type: string, targetId: number, isFavorited: boolean) {
  const category = toFavoriteCategory(type)
  const fetchKey = `${username}:${category}:${targetId}`
  favoriteStatusCache.set(fetchKey, { isFavorited, timestamp: Date.now() })
}

export function FavoriteButton({ targetId, type, title, variant = "secondary", size = "sm", showLabel = false, className }: FavoriteButtonProps) {
  const { data: session } = useSession()
  const { user } = useUser()
  const username = user?.username || (session?.user as { username?: string })?.username
  const isAuthenticated = Boolean(username)

  const numericTargetId = Number(targetId)

  const [isFavorited, setIsFavorited] = useState(false)
  const [isPending, setIsPending] = useState(false)

  // Fetch favorite status whenever target entity or authentication changes (deduplicated)
  useEffect(() => {
    if (!isAuthenticated || !username || !numericTargetId) {
      setIsFavorited(false)
      return
    }

    const category = toFavoriteCategory(type)
    const fetchKey = `${username}:${category}:${numericTargetId}`
    const cached = favoriteStatusCache.get(fetchKey)
    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      setIsFavorited(cached.isFavorited)
      return
    }

    let isMounted = true
    fetchFavoriteStatusDeduplicated(username, type, numericTargetId).then((status) => {
      if (isMounted) {
        setIsFavorited(status)
      }
    })

    return () => {
      isMounted = false
    }
  }, [isAuthenticated, username, numericTargetId, type])

  // Listen for favorite updates dispatched elsewhere (e.g. modal)
  useEffect(() => {
    const handleFavoriteUpdate = (event: Event) => {
      const customEvent = event as CustomEvent<{
        targetId: number
        type: string
        isFavorited: boolean
      }>
      if (customEvent.detail && customEvent.detail.targetId === numericTargetId && customEvent.detail.type === type) {
        setIsFavorited(customEvent.detail.isFavorited)
        if (username) {
          updateFavoriteCache(username, type, numericTargetId, customEvent.detail.isFavorited)
        }
      }
    }

    window.addEventListener("iris:favorite-updated", handleFavoriteUpdate)
    return () => {
      window.removeEventListener("iris:favorite-updated", handleFavoriteUpdate)
    }
  }, [username, numericTargetId, type])

  const handleToggleFavorite = useCallback(async () => {
    if (!isAuthenticated || !username) {
      toast.info("Please sign in to favorite this item")
      return
    }

    if (isPending) return

    const previousState = isFavorited
    const nextState = !previousState
    const category = toFavoriteCategory(type)

    // Instant optimistic update without animations
    setIsFavorited(nextState)
    setIsPending(true)

    try {
      if (nextState) {
        const { data, error } = await elysia.eleuthia.favorites.post({
          category,
          targetId: numericTargetId,
        })
        if (error || !data) {
          setIsFavorited(previousState)
          toast.error("Failed to update favorites")
          return
        }
        setIsFavorited(true)
        updateFavoriteCache(username, type, numericTargetId, true)
        window.dispatchEvent(
          new CustomEvent("iris:favorite-updated", {
            detail: {
              targetId: numericTargetId,
              type,
              isFavorited: true,
            },
          })
        )
        toast.success(data.message || `Added ${title || `${type} #${numericTargetId}`} to favorites`)
      } else {
        const { data, error } = await elysia.eleuthia.favorites({ category })({ targetId: numericTargetId }).delete()
        if (error || !data) {
          setIsFavorited(previousState)
          toast.error("Failed to update favorites")
          return
        }
        setIsFavorited(false)
        updateFavoriteCache(username, type, numericTargetId, false)
        window.dispatchEvent(
          new CustomEvent("iris:favorite-updated", {
            detail: {
              targetId: numericTargetId,
              type,
              isFavorited: false,
            },
          })
        )
        toast.success(data.message || `Removed ${title || `${type} #${numericTargetId}`} from favorites`)
      }
    } catch {
      setIsFavorited(previousState)
      toast.error("An error occurred while updating favorites")
    } finally {
      setIsPending(false)
    }
  }, [isAuthenticated, username, isPending, isFavorited, numericTargetId, type, title])

  const tooltipText = isFavorited ? "Remove from favorites" : "Add to favorites"

  const buttonContent = (
    <Button
      variant={variant === "default" ? "primary" : variant}
      size={size === "default" ? "m" : size === "sm" ? "s" : size === "icon-sm" ? "s" : size === "icon" ? "m" : "xs"}
      iconOnly={size === "icon" || size === "icon-sm"}
      disabled={isPending}
      aria-label={tooltipText}
      aria-pressed={isFavorited}
      aria-busy={isPending}
      onClick={handleToggleFavorite}
      className={cn(
        "transition-none",
        isFavorited ? "text-primary-vibrant hover:text-primary-vibrant" : "text-(--foreground) hover:text-primary-vibrant",
        className
      )}
    >
      <IconHeart data-icon={showLabel ? "inline-start" : undefined} className={cn("transition-none", isFavorited && "fill-current text-primary-vibrant")} aria-hidden="true" />
      {showLabel && <span className="text-xs font-semibold">{isFavorited ? "Favorited" : "Favorite"}</span>}
    </Button>
  )

  return (
    <Tooltip delayDuration={200}>
      <TooltipTrigger>{buttonContent}</TooltipTrigger>
      <TooltipContent className="transition-none">{tooltipText}</TooltipContent>
    </Tooltip>
  )
}
