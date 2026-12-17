"use client"

import React, { useState, useEffect, useCallback, useRef } from "react"
import Image from "next/image"
import { useSession } from "@NamelessLiberty/eleuthia/context/session-context"
import { toast } from "@NamelessLiberty/hephaestus"
import { IconCornerDownRight, IconTrash, IconPencil, IconAlertTriangle, IconEye, IconEyeOff, IconCrown, IconSend, IconCheck, IconLoader2, IconMessages, IconLock, IconClock } from "@NamelessLiberty/hephaestus/icons"
import { elysia } from "@/lib/elysia"
import { resolveUserId } from "@/lib/user-profile"
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
  Switch,
  Textarea,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  cn,
} from "@NamelessLiberty/hephaestus"
import { getDisplayNameStyleCss, getDisplayNameEffectClasses, type UserProfileCustomization, type DisplayNameStyle } from "@NamelessLiberty/shared"
import { UserProfilePopover } from "@/components/navigation/settings-tabs/account/profile/profile-preview-card"
import type { MediaListType } from "./types"
import { useTranslations } from "next-intl"

export interface CommentAuthor {
  id: string
  username: string
  displayName: string | null
  avatarUrl: string | null
  avatarFrame: string | null
  bannerUrl?: string | null
  nameplateUrl?: string | null
  sidebarBannerUrl?: string | null
  bio?: string | null
  statusText?: string | null
  pronouns?: string | null
  displayNameStyle?: DisplayNameStyle | null
}

export interface CommentReply {
  id: string
  commentId: string
  authorId: string
  content: string
  createdAt: string | Date
  updatedAt: string | Date
  author: CommentAuthor
}

export interface ListCommentItem {
  id: string
  listOwnerId: string
  mediaType: string
  authorId: string
  content: string
  isSpoiler: boolean
  createdAt: string | Date
  updatedAt: string | Date
  author: CommentAuthor
  reply: CommentReply | null
}

export interface ListCommentsTabProps {
  username: string
  userId?: string
  mediaType: MediaListType
  isOwner: boolean
}

function isValidFrameUrl(url?: string | null): url is string {
  if (!url || typeof url !== "string") return false
  const trimmed = url.trim()
  return trimmed !== "" && trimmed !== "none" && (trimmed.startsWith("/") || trimmed.startsWith("http") || trimmed.startsWith("data:"))
}

function formatCommentDate(dateStr: string | Date): {
  relative: string
  full: string
} {
  try {
    const d = new Date(dateStr)
    const full = d.toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    })
    const now = Date.now()
    const diffMs = now - d.getTime()
    const diffSec = Math.floor(diffMs / 1000)
    const diffMin = Math.floor(diffSec / 60)
    const diffHour = Math.floor(diffMin / 60)
    const diffDay = Math.floor(diffHour / 24)

    if (diffSec < 45) return { relative: "just now", full }
    if (diffMin < 60) return { relative: `${diffMin}m ago`, full }
    if (diffHour < 24) return { relative: `${diffHour}h ago`, full }
    if (diffDay < 7) return { relative: `${diffDay}d ago`, full }
    return {
      relative: d.toLocaleDateString(undefined, { dateStyle: "medium" }),
      full,
    }
  } catch {
    const fallback = String(dateStr)
    return { relative: fallback, full: fallback }
  }
}

function getPaginationPages(currentPage: number, totalPages: number): (number | "ellipsis")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1)
  }

  if (currentPage <= 4) {
    return [1, 2, 3, 4, 5, "ellipsis", totalPages]
  }

  if (currentPage >= totalPages - 3) {
    return [1, "ellipsis", totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages]
  }

  return [1, "ellipsis", currentPage - 1, currentPage, currentPage + 1, "ellipsis", totalPages]
}

export function ListCommentsTab({ username, userId, mediaType, isOwner }: ListCommentsTabProps): React.JSX.Element {
  const t = useTranslations("borealis.listComments")
  const { data: session, status } = useSession()
  const isAuthenticated = status === "authenticated" && Boolean(session?.user?.id)

  const [comments, setComments] = useState<ListCommentItem[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Pagination State (6 comments per page from API, stored in URL e.g. ?page=1)
  const COMMENTS_PER_PAGE = 6
  const [currentPage, setCurrentPage] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search)
      const pageParam = parseInt(params.get("page") || "1", 10)
      if (!isNaN(pageParam) && pageParam >= 1) {
        return pageParam
      }
    }
    return 1
  })
  const [totalComments, setTotalComments] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const isFetchingRef = useRef(false)

  const paginationPages = getPaginationPages(currentPage, totalPages)

  // Navigate to a page and update URL search parameters
  const navigateToPage = useCallback((newPage: number, replace: boolean = false) => {
    setCurrentPage(newPage)
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href)
      url.searchParams.set("page", String(newPage))
      if (replace) {
        window.history.replaceState({}, "", url.toString())
      } else {
        window.history.pushState({}, "", url.toString())
      }
    }
  }, [])

  // Ensure ?page= is persisted in the URL
  useEffect(() => {
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href)
      const pageInUrl = url.searchParams.get("page")
      if (pageInUrl !== String(currentPage)) {
        url.searchParams.set("page", String(currentPage))
        window.history.replaceState({}, "", url.toString())
      }
    }
  }, [currentPage])

  // Listen to browser popstate (back/forward) navigation for page changes
  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search)
      const pageParam = parseInt(params.get("page") || "1", 10)
      const validPage = !isNaN(pageParam) && pageParam >= 1 ? pageParam : 1
      setCurrentPage((prev) => (prev !== validPage ? validPage : prev))
    }

    window.addEventListener("popstate", handlePopState)
    return () => window.removeEventListener("popstate", handlePopState)
  }, [])

  // New Comment Form State
  const [commentText, setCommentText] = useState("")
  const [isSpoiler, setIsSpoiler] = useState(false)
  const [isSubmittingComment, setIsSubmittingComment] = useState(false)

  // Revealing Spoilers State
  const [revealedSpoilers, setRevealedSpoilers] = useState<Set<string>>(new Set())

  // Inline Reply Form (Owner only)
  const [replyingToId, setReplyingToId] = useState<string | null>(null)
  const [replyText, setReplyText] = useState("")
  const [isSubmittingReply, setIsSubmittingReply] = useState(false)

  // Inline Edit Reply State (Owner only)
  const [editingReplyId, setEditingReplyId] = useState<string | null>(null)
  const [editReplyText, setEditReplyText] = useState("")
  const [isSavingEditReply, setIsSavingEditReply] = useState(false)

  // Delete Modals State
  const [deleteCommentTarget, setDeleteCommentTarget] = useState<ListCommentItem | null>(null)
  const [isDeletingComment, setIsDeletingComment] = useState(false)

  const [deleteReplyTarget, setDeleteReplyTarget] = useState<CommentReply | null>(null)
  const [isDeletingReply, setIsDeletingReply] = useState(false)

  const getTargetUserId = useCallback(async () => {
    if (userId) return userId
    return await resolveUserId(username)
  }, [userId, username])

  const fetchComments = useCallback(
    async (pageToFetch: number) => {
      if (isFetchingRef.current) return
      isFetchingRef.current = true

      try {
        const targetId = await getTargetUserId()
        if (!targetId) return

        const res = await elysia.eleuthia.comments
          .lists({ userId: targetId })({ mediaType })
          .get({
            query: {
              page: pageToFetch,
              limit: COMMENTS_PER_PAGE,
            },
          })

        if (!res.error && res.data?.success && Array.isArray(res.data.comments)) {
          setComments(res.data.comments as any)
          const pagination = res.data.pagination
          if (pagination) {
            const total = pagination.total ?? 0
            const calculatedTotalPages = Math.max(1, pagination.totalPages ?? 1)
            setTotalComments(total)
            setTotalPages(calculatedTotalPages)
            if (pageToFetch > calculatedTotalPages && total > 0) {
              navigateToPage(calculatedTotalPages, true)
            }
          } else {
            setTotalComments(res.data.comments.length)
            setTotalPages(1)
          }
        } else if (res.error) {
          console.error("[ListCommentsTab] Error fetching comments:", res.error)
        }
      } catch (err) {
        console.error("[ListCommentsTab] Unexpected fetch error:", err)
      } finally {
        setIsLoading(false)
        isFetchingRef.current = false
      }
    },
    [getTargetUserId, mediaType, navigateToPage]
  )

  useEffect(() => {
    setIsLoading(true)
    fetchComments(currentPage)
  }, [currentPage, fetchComments])

  const toggleSpoiler = (commentId: string) => {
    setRevealedSpoilers((prev) => {
      const next = new Set(prev)
      if (next.has(commentId)) {
        next.delete(commentId)
      } else {
        next.add(commentId)
      }
      return next
    })
  }

  // Rate limiting state (429 handling)
  const [rateLimitSeconds, setRateLimitSeconds] = useState<number | null>(null)
  const rateLimitTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const rateLimitToastId = "comment-rate-limit-toast"

  const startRateLimitCountdown = useCallback((seconds: number) => {
    if (rateLimitTimerRef.current) {
      clearInterval(rateLimitTimerRef.current)
      rateLimitTimerRef.current = null
    }

    setRateLimitSeconds(seconds)

    toast.error(`Rate limit reached: Please wait ${seconds}s before commenting again.`, {
      id: rateLimitToastId,
      duration: 4000,
    })

    let remaining = seconds
    rateLimitTimerRef.current = setInterval(() => {
      remaining -= 1
      if (remaining <= 0) {
        if (rateLimitTimerRef.current) {
          clearInterval(rateLimitTimerRef.current)
          rateLimitTimerRef.current = null
        }
        setRateLimitSeconds(null)
        toast.success("Rate limit ended. You can now post comments again.", {
          id: rateLimitToastId,
          duration: 5000,
        })
      } else {
        setRateLimitSeconds(remaining)
      }
    }, 1000)
  }, [])

  useEffect(() => {
    return () => {
      if (rateLimitTimerRef.current) {
        clearInterval(rateLimitTimerRef.current)
      }
    }
  }, [])

  // Handle Post Comment
  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!commentText.trim()) return

    if (!isAuthenticated) {
      toast.error("Please sign in to post a comment.")
      return
    }

    if (rateLimitSeconds !== null && rateLimitSeconds > 0) {
      toast.error(`Rate limit active: Please wait ${rateLimitSeconds}s before commenting again.`, {
        id: rateLimitToastId,
        duration: 3000,
      })
      return
    }

    setIsSubmittingComment(true)
    try {
      const targetId = await getTargetUserId()
      if (!targetId) return

      const res = await elysia.eleuthia.comments.lists({ userId: targetId })({ mediaType }).post({
        content: commentText.trim(),
        isSpoiler,
      })

      const isRateLimited = res.status === 429

      if (isRateLimited) {
        startRateLimitCountdown(60)
        return
      }

      if (!res.error && res.data?.success && res.data.comment) {
        setCommentText("")
        setIsSpoiler(false)
        toast.success("Comment posted successfully.")
        if (currentPage === 1) {
          setIsLoading(true)
          fetchComments(1)
        } else {
          navigateToPage(1, true)
        }
      } else {
        const rawErr = res.error && typeof res.error === "object" && "value" in res.error ? (res.error as { value: { message?: string } | string }).value : null
        const errMessage = typeof rawErr === "string" ? rawErr : rawErr?.message || "Failed to post comment."
        toast.error(errMessage)
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "An unexpected error occurred while posting your comment.")
    } finally {
      setIsSubmittingComment(false)
    }
  }

  // Handle Post Reply (Owner only, 1 reply max)
  const handlePostReply = async (commentId: string) => {
    if (!replyText.trim()) return

    setIsSubmittingReply(true)
    try {
      const res = await elysia.eleuthia.comments({ commentId }).reply.post({
        content: replyText.trim(),
      })

      const createdReply = res.data?.reply || (res.data as any)?.data
      if (!res.error && res.data?.success && createdReply) {
        setComments((prev) => prev.map((c) => (c.id === commentId ? { ...c, reply: createdReply as any } : c)))
        setReplyingToId(null)
        setReplyText("")
        toast.success("Reply posted successfully.")
      } else {
        const rawErr = res.error && typeof res.error === "object" && "value" in res.error ? (res.error as { value: { message?: string } | string }).value : null
        const errMessage = typeof rawErr === "string" ? rawErr : rawErr?.message || "Failed to post reply."
        toast.error(errMessage)
      }
    } catch {
      toast.error("An unexpected error occurred while posting your reply.")
    } finally {
      setIsSubmittingReply(false)
    }
  }

  // Handle Edit Reply (Owner only)
  const handleSaveEditReply = async (commentId: string) => {
    if (!editReplyText.trim()) return

    setIsSavingEditReply(true)
    try {
      const res = await elysia.eleuthia.comments({ commentId }).reply({ replyId: editingReplyId! }).patch({
        content: editReplyText.trim(),
      })

      const updatedReply = res.data?.reply || (res.data as any)?.data
      if (!res.error && res.data?.success && updatedReply) {
        setComments((prev) => prev.map((c) => (c.id === commentId ? { ...c, reply: updatedReply as any } : c)))
        setEditingReplyId(null)
        setEditReplyText("")
        toast.success("Reply updated successfully.")
      } else {
        const rawErr = res.error && typeof res.error === "object" && "value" in res.error ? (res.error as { value: { message?: string } | string }).value : null
        const errMessage = typeof rawErr === "string" ? rawErr : rawErr?.message || "Failed to update reply."
        toast.error(errMessage)
      }
    } catch {
      toast.error("An unexpected error occurred while updating the reply.")
    } finally {
      setIsSavingEditReply(false)
    }
  }

  // Handle Delete Reply (Owner only)
  const handleConfirmDeleteReply = async () => {
    if (!deleteReplyTarget) return

    setIsDeletingReply(true)
    try {
      const res = await elysia.eleuthia.comments({ commentId: deleteReplyTarget.commentId }).reply({ replyId: deleteReplyTarget.id }).delete()

      if (!res.error) {
        setComments((prev) => prev.map((c) => (c.id === deleteReplyTarget.commentId ? { ...c, reply: null } : c)))
        toast.success("Reply deleted.")
        setDeleteReplyTarget(null)
      } else {
        const rawErr = res.error && typeof res.error === "object" && "value" in res.error ? (res.error as { value: { message?: string } | string }).value : null
        const errMessage = typeof rawErr === "string" ? rawErr : rawErr?.message || "Failed to delete reply."
        toast.error(errMessage)
      }
    } catch {
      toast.error("An unexpected error occurred while deleting the reply.")
    } finally {
      setIsDeletingReply(false)
    }
  }

  // Handle Delete Comment (Owner only, cascades to delete reply)
  const handleConfirmDeleteComment = async () => {
    if (!deleteCommentTarget) return

    setIsDeletingComment(true)
    try {
      const res = await elysia.eleuthia.comments({ commentId: deleteCommentTarget.id }).delete()

      if (!res.error) {
        toast.success("Comment and any replies deleted.")
        setDeleteCommentTarget(null)
        if (comments.length <= 1 && currentPage > 1) {
          navigateToPage(currentPage - 1, true)
        } else {
          setIsLoading(true)
          fetchComments(currentPage)
        }
      } else {
        const rawErr = res.error && typeof res.error === "object" && "value" in res.error ? (res.error as { value: { message?: string } | string }).value : null
        const errMessage = typeof rawErr === "string" ? rawErr : rawErr?.message || "Failed to delete comment."
        toast.error(errMessage)
      }
    } catch {
      toast.error("An unexpected error occurred while deleting the comment.")
    } finally {
      setIsDeletingComment(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* Comment Input Box */}
      <div className="border-(--border) bg-(--surface)/50 focus-within:border-(--border)-bright focus-within:bg-(--surface)/70 rounded-2xl border p-3.5 shadow-xs backdrop-blur-xl transition-all">
        {isAuthenticated ? (
          <form onSubmit={handlePostComment} className="space-y-2">
            <Textarea
              placeholder={`Leave a comment on ${username}'s ${mediaType} list...`}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              rows={2}
              className="min-h-[44px] w-full resize-none border-0 bg-transparent p-0.5 text-sm shadow-none placeholder:text-(--color-grey-vibrant)/60 focus-visible:ring-0"
              maxLength={5000}
              disabled={isSubmittingComment}
            />

            <div className="border-(--border)/40 flex flex-wrap items-center justify-between gap-2 border-t pt-2">
              {/* Spoiler Toggle */}
              <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-(--color-grey-vibrant) transition-colors select-none hover:text-(--foreground)">
                <Switch checked={isSpoiler} onCheckedChange={setIsSpoiler} disabled={isSubmittingComment} />
                <div className="flex items-center gap-1">
                  {isSpoiler ? <IconEyeOff className="size-3.5 text-negative-vibrant" /> : <IconEye className="size-3.5" />}
                  <span className={cn(isSpoiler && "font-semibold text-negative-vibrant")}>{t("markAsSpoiler")}</span>
                </div>
              </label>

              {/* Submit Button */}
              <Button type="submit" variant="primary" size="s" disabled={isSubmittingComment || !commentText.trim() || Boolean(rateLimitSeconds)} className="h-7 gap-1.5 rounded-xl px-3 text-xs shadow-xs">
                {isSubmittingComment ? (
                  <>
                    <IconLoader2 className="size-3.5 animate-spin" />
                    <span>{t("posting")}</span>
                  </>
                ) : rateLimitSeconds ? (
                  <>
                    <IconClock className="size-3.5 animate-pulse" />
                    <span>Rate limit ({rateLimitSeconds}s)</span>
                  </>
                ) : (
                  <>
                    <IconSend className="size-3.5" />
                    <span>{t("postComment")}</span>
                  </>
                )}
              </Button>
            </div>
          </form>
        ) : (
          <div className="flex items-center justify-center gap-2 py-2 text-center">
            <IconLock className="size-3.5 text-(--color-grey-vibrant)" />
            <p className="text-xs text-(--color-grey-vibrant)">Sign in to join the discussion on {username}&apos;s list.</p>
          </div>
        )}
      </div>

      {/* Comments Feed */}
      {isLoading ? (
        <div className="divide-frost/30 border-(--border) bg-(--surface)/40 divide-y rounded-2xl border backdrop-blur-xl">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex animate-pulse items-start gap-3 p-3.5">
              <div className="size-8 shrink-0 rounded-full bg-(--accent)/70" />
              <div className="flex-1 space-y-1.5">
                <div className="flex items-center gap-2">
                  <div className="h-3.5 w-24 rounded-md bg-(--accent)/70" />
                  <div className="h-2.5 w-12 rounded-md bg-(--accent)/50" />
                </div>
                <div className="h-3 w-3/4 rounded-md bg-(--accent)/50" />
              </div>
            </div>
          ))}
        </div>
      ) : comments.length === 0 ? (
        <div className="border-(--border)/60 bg-(--surface)/25 flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed p-8 text-center backdrop-blur-md">
          <div className="flex size-9 items-center justify-center rounded-xl bg-(--color-primary-vibrant)/10 text-(--color-primary-vibrant)">
            <IconMessages className="size-4.5" />
          </div>
          <h3 className="font-heading text-sm font-semibold text-(--foreground)">{t("noComments")}</h3>
          <p className="max-w-xs text-xs text-(--color-grey-vibrant)">
            Be the first to share your thoughts on {username}&apos;s {mediaType} list.
          </p>
        </div>
      ) : (
        <div className="divide-frost/40 border-(--border) bg-(--surface)/40 divide-y overflow-hidden rounded-2xl border shadow-xs backdrop-blur-xl">
          {comments.map((comment) => {
            const isRevealed = revealedSpoilers.has(comment.id)
            const commentDate = formatCommentDate(comment.createdAt)
            const authorStyle = getDisplayNameStyleCss(comment.author.displayNameStyle ?? undefined)
            const authorEffect = getDisplayNameEffectClasses(comment.author.displayNameStyle?.effect ?? undefined)

            const authorHasDisplayName = Boolean(comment.author.displayName && comment.author.displayName.trim() !== "")
            const authorNameToDisplay = authorHasDisplayName ? comment.author.displayName! : comment.author.username

            const isAuthorListOwner = comment.author.username.toLowerCase() === username.toLowerCase()

            const authorProfile: UserProfileCustomization = {
              displayName: comment.author.displayName || "",
              displayNameStyle: comment.author.displayNameStyle || {
                font: "primary",
                effect: "solid",
                color: "currentColor",
                color2: "#8b5cf6",
                colors: ["#a855f7", "#3b82f6", "#10b981", "#f59e0b", "#ef4444"],
              },
              pronouns: comment.author.pronouns || "",
              statusText: comment.author.statusText || "",
              bio: comment.author.bio || "",
              avatarUrl: comment.author.avatarUrl,
              bannerUrl: comment.author.bannerUrl || null,
              nameplateUrl: comment.author.nameplateUrl || null,
              sidebarBannerUrl: comment.author.nameplateUrl || null,
              avatarFrame: comment.author.avatarFrame,
            }

            const reply = comment.reply
            const replyHasDisplayName = Boolean(reply?.author.displayName && reply.author.displayName.trim() !== "")
            const replyAuthorNameToDisplay = replyHasDisplayName ? reply!.author.displayName! : reply?.author.username || ""

            const replyAuthorProfile: UserProfileCustomization | null = reply
              ? {
                  displayName: reply.author.displayName || "",
                  displayNameStyle: reply.author.displayNameStyle || {
                    font: "primary",
                    effect: "solid",
                    color: "currentColor",
                    color2: "#8b5cf6",
                    colors: ["#a855f7", "#3b82f6", "#10b981", "#f59e0b", "#ef4444"],
                  },
                  pronouns: reply.author.pronouns || "",
                  statusText: reply.author.statusText || "",
                  bio: reply.author.bio || "",
                  avatarUrl: reply.author.avatarUrl,
                  bannerUrl: reply.author.bannerUrl || null,
                  nameplateUrl: reply.author.nameplateUrl || null,
                  sidebarBannerUrl: reply.author.sidebarBannerUrl || null,
                  avatarFrame: reply.author.avatarFrame,
                }
              : null

            return (
              <div key={comment.id} className="hover:bg-(--surface)/40 p-3.5 transition-colors sm:p-4">
                <div className="flex items-start gap-3">
                  {/* Avatar with Profile Popover */}
                  <UserProfilePopover
                    profile={authorProfile}
                    username={comment.author.username}
                    userId={comment.authorId}
                    isOwner={isAuthorListOwner}
                    placement="right top"
                    className="group relative flex shrink-0 cursor-pointer items-center justify-center rounded-full transition-transform hover:scale-105 focus:outline-hidden"
                  >
                    <Avatar className="size-8 border border-(--border)/80 bg-(--background) shadow-xs sm:size-9">
                      {comment.author.avatarUrl ? <AvatarImage src={comment.author.avatarUrl} alt={authorNameToDisplay} /> : null}
                      <AvatarFallback className="bg-(--color-primary-vibrant)/15 text-xs font-black text-(--color-primary-vibrant) uppercase">{authorNameToDisplay.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    {isValidFrameUrl(comment.author.avatarFrame) && (
                      <div className="pointer-events-none absolute -inset-1.5 z-10 size-11 select-none">
                        <Image src={comment.author.avatarFrame} alt={t("avatarFrameAlt")} fill sizes="44px" unoptimized className="object-contain" />
                      </div>
                    )}
                  </UserProfilePopover>

                  {/* Right Column: Author Info, Actions, Comment Body & Reply */}
                  <div className="min-w-0 flex-1 space-y-1">
                    {/* Header Row */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <UserProfilePopover
                          profile={authorProfile}
                          username={comment.author.username}
                          userId={comment.authorId}
                          isOwner={isAuthorListOwner}
                          placement="right top"
                          className={cn("cursor-pointer text-start text-xs font-semibold tracking-tight transition-all hover:underline focus:outline-hidden sm:text-sm", authorEffect)}
                          style={authorStyle}
                        >
                          {authorNameToDisplay}
                        </UserProfilePopover>

                        {comment.isSpoiler && (
                          <Badge variant="destructive" className="h-4 px-1.5 text-[10px] font-semibold">
                            Spoiler
                          </Badge>
                        )}

                        <Tooltip delayDuration={300}>
                          <TooltipTrigger>
                            <span className="cursor-default text-[11px] text-(--color-grey-vibrant) hover:underline">
                              {commentDate.relative}
                            </span>
                          </TooltipTrigger>
                          <TooltipContent className="text-xs">{commentDate.full}</TooltipContent>
                        </Tooltip>
                      </div>

                      {/* Owner Action Buttons */}
                      {isOwner && (
                        <div className="flex items-center gap-0.5">
                          {/* Reply Button (Only shown if no reply exists yet; 1 reply max) */}
                          {!comment.reply && replyingToId !== comment.id && (
                            <Button
                              variant="ghost"
                              size="s"
                              onClick={() => {
                                setReplyingToId(comment.id)
                                setReplyText("")
                              }}
                              className="h-6 gap-1 rounded-xl px-2 text-xs font-medium text-(--color-grey-vibrant) hover:text-(--foreground)"
                            >
                              <IconCornerDownRight className="size-3" />
                              <span>{t("reply")}</span>
                            </Button>
                          )}

                          {/* Delete Comment Button */}
                          <Tooltip delayDuration={300}>
                            <TooltipTrigger>
                              <Button type="button" variant="ghost" size="xs" iconOnly onClick={() => setDeleteCommentTarget(comment)} className="text-(--color-grey-vibrant) hover:text-(--color-negative-vibrant)">
                                <IconTrash className="size-3" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent className="text-xs">{t("deleteComment")}</TooltipContent>
                          </Tooltip>
                        </div>
                      )}
                    </div>

                    {/* Comment Body */}
                    {comment.isSpoiler && !isRevealed ? (
                      <button
                        type="button"
                        onClick={() => toggleSpoiler(comment.id)}
                        className="group flex w-full cursor-pointer items-center justify-between rounded-xl border border-destructive/20 bg-negative-vibrant/5 px-3 py-2 text-start transition-all hover:bg-negative-vibrant/10"
                      >
                        <div className="flex items-center gap-1.5 text-xs font-medium text-negative-vibrant">
                          <IconAlertTriangle className="size-3.5 shrink-0" />
                          <span>{t("containsSpoilers")}</span>
                        </div>
                        <span className="text-[11px] text-(--color-grey-vibrant) underline underline-offset-2 group-hover:text-(--foreground)">{t("reveal")}</span>
                      </button>
                    ) : (
                      <div className="space-y-1">
                        <p className="text-xs leading-relaxed break-words whitespace-pre-wrap text-(--foreground) sm:text-sm">{comment.content}</p>
                        {comment.isSpoiler && isRevealed && (
                          <button type="button" onClick={() => toggleSpoiler(comment.id)} className="text-[11px] font-medium text-(--color-grey-vibrant) hover:text-(--foreground) hover:underline">
                            Hide spoiler
                          </button>
                        )}
                      </div>
                    )}

                    {/* Inline Reply Form for List Owner */}
                    {isOwner && replyingToId === comment.id && (
                      <div className="mt-2.5 space-y-2 rounded-xl border border-(--color-primary-vibrant)/30 bg-(--accent)/20 p-2.5">
                        <Textarea
                          placeholder={t("replyPlaceholder")}
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          rows={2}
                          className="min-h-[40px] w-full resize-none border-0 bg-transparent p-1 text-xs shadow-none placeholder:text-(--color-grey-vibrant)/60 focus-visible:ring-0 sm:text-sm"
                          disabled={isSubmittingReply}
                          maxLength={5000}
                          autoFocus
                        />
                        <div className="flex items-center justify-end gap-1.5 border-t border-(--border)/30 pt-1.5">
                          <Button
                            variant="ghost"
                            size="s"
                            onClick={() => {
                              setReplyingToId(null)
                              setReplyText("")
                            }}
                            disabled={isSubmittingReply}
                            className="h-6 rounded-xl px-2 text-xs"
                          >
                            Cancel
                          </Button>
                          <Button variant="primary" size="s" onClick={() => handlePostReply(comment.id)} disabled={isSubmittingReply || !replyText.trim()} className="h-6 gap-1 rounded-xl px-2.5 text-xs shadow-xs">
                            {isSubmittingReply ? (
                              <>
                                <IconLoader2 className="size-3 animate-spin" />
                                <span>{t("replying")}</span>
                              </>
                            ) : (
                              <>
                                <IconCornerDownRight className="size-3" />
                                <span>{t("reply")}</span>
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                    )}

                    {/* Owner Reply Block */}
                    {reply && replyAuthorProfile && (
                      <div className="border-(--border)/60 bg-(--surface) mt-2.5 flex items-start gap-2.5 rounded-xl border p-2.5 backdrop-blur-sm sm:p-3">
                        {/* Owner Avatar */}
                        <UserProfilePopover
                          profile={replyAuthorProfile}
                          username={reply.author.username}
                          userId={reply.authorId}
                          isOwner={true}
                          placement="right top"
                          className="group relative flex shrink-0 cursor-pointer items-center justify-center rounded-full transition-transform hover:scale-105 focus:outline-hidden"
                        >
                          <Avatar className="size-7 border border-(--color-primary-vibrant)/40 bg-(--background) shadow-xs">
                            {reply.author.avatarUrl ? <AvatarImage src={reply.author.avatarUrl} alt={replyAuthorNameToDisplay} /> : null}
                            <AvatarFallback className="bg-(--color-primary-vibrant)/15 text-[10px] font-black text-(--color-primary-vibrant) uppercase">{replyAuthorNameToDisplay.charAt(0).toUpperCase()}</AvatarFallback>
                          </Avatar>
                          {isValidFrameUrl(reply.author.avatarFrame) && (
                            <div className="pointer-events-none absolute -inset-1 z-10 size-9 select-none">
                              <Image src={reply.author.avatarFrame} alt={t("avatarFrameAlt")} fill sizes="36px" unoptimized className="object-contain" />
                            </div>
                          )}
                        </UserProfilePopover>

                        {/* Reply Content Column */}
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <UserProfilePopover
                                profile={replyAuthorProfile}
                                username={reply.author.username}
                                userId={reply.authorId}
                                isOwner={true}
                                placement="right top"
                                className={cn("cursor-pointer text-start text-xs font-semibold text-(--foreground) hover:underline focus:outline-hidden", getDisplayNameEffectClasses(reply.author.displayNameStyle?.effect ?? undefined))}
                                style={getDisplayNameStyleCss(reply.author.displayNameStyle ?? undefined)}
                              >
                                {replyAuthorNameToDisplay}
                              </UserProfilePopover>

                              <Badge variant="outline" className="h-3.5 gap-0.5 border-(--color-primary-vibrant)/40 bg-(--color-primary-vibrant)/10 px-1 text-[9px] font-bold text-(--color-primary-vibrant)">
                                <IconCrown className="size-2.5" />
                                <span>{t("owner")}</span>
                              </Badge>

                              <Tooltip delayDuration={300}>
                                <TooltipTrigger>
                                  <span className="cursor-default text-[10px] text-(--color-grey-vibrant) hover:underline">
                                    {formatCommentDate(reply.createdAt).relative}
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent className="text-xs">{formatCommentDate(reply.createdAt).full}</TooltipContent>
                              </Tooltip>
                            </div>

                            {/* Owner Reply Controls */}
                            {isOwner && editingReplyId !== reply.id && (
                              <div className="flex items-center gap-0.5">
                                <Tooltip delayDuration={300}>
                                  <TooltipTrigger>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="xs"
                                      iconOnly
                                      onClick={() => {
                                        setEditingReplyId(reply.id)
                                        setEditReplyText(reply.content)
                                      }}
                                      className="text-(--color-grey-vibrant) hover:text-(--foreground)"
                                    >
                                      <IconPencil className="size-2.5" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent className="text-xs">{t("editReply")}</TooltipContent>
                                </Tooltip>

                                <Tooltip delayDuration={300}>
                                  <TooltipTrigger>
                                    <Button type="button" variant="ghost" size="xs" iconOnly onClick={() => setDeleteReplyTarget(reply)} className="text-(--color-grey-vibrant) hover:text-(--color-negative-vibrant)">
                                      <IconTrash className="size-2.5" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent className="text-xs">{t("deleteReply")}</TooltipContent>
                                </Tooltip>
                              </div>
                            )}
                          </div>

                          {/* Reply Text or Inline Edit */}
                          {isOwner && editingReplyId === reply.id ? (
                            <div className="space-y-1.5 pt-0.5">
                              <Textarea
                                value={editReplyText}
                                onChange={(e) => setEditReplyText(e.target.value)}
                                rows={2}
                                className="min-h-[38px] w-full resize-none border-0 bg-transparent p-1 text-xs shadow-none focus-visible:ring-0"
                                disabled={isSavingEditReply}
                                maxLength={5000}
                                autoFocus
                              />
                              <div className="flex items-center justify-end gap-1.5 border-t border-(--border)/30 pt-1">
                                <Button
                                  variant="ghost"
                                  size="s"
                                  onClick={() => {
                                    setEditingReplyId(null)
                                    setEditReplyText("")
                                  }}
                                  disabled={isSavingEditReply}
                                  className="h-6 rounded-xl px-2 text-xs"
                                >
                                  Cancel
                                </Button>
                                <Button variant="primary" size="s" onClick={() => handleSaveEditReply(comment.id)} disabled={isSavingEditReply || !editReplyText.trim()} className="h-6 gap-1 rounded-xl px-2.5 text-xs shadow-xs">
                                  {isSavingEditReply ? (
                                    <>
                                      <IconLoader2 className="size-3 animate-spin" />
                                      <span>{t("saving")}</span>
                                    </>
                                  ) : (
                                    <>
                                      <IconCheck className="size-3" />
                                      <span>{t("save")}</span>
                                    </>
                                  )}
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <p className="text-xs leading-relaxed break-words whitespace-pre-wrap text-(--foreground) sm:text-sm">{reply.content}</p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Comments Pagination */}
      {!isLoading && totalComments > 0 && totalPages > 1 && (
        <div className="flex flex-col items-center justify-between gap-3 pt-1 sm:flex-row">
          <p className="text-xs text-(--color-grey-vibrant)">
            Showing{" "}
            <span className="font-medium text-(--foreground)">
              {(currentPage - 1) * COMMENTS_PER_PAGE + 1}–{Math.min((currentPage - 1) * COMMENTS_PER_PAGE + comments.length, totalComments)}
            </span>{" "}
            of <span className="font-medium text-(--foreground)">{totalComments}</span> comments
          </p>

          <Pagination className="mx-0 w-auto">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  disabled={currentPage <= 1 || isLoading}
                  onClick={() => {
                    if (currentPage > 1 && !isLoading) {
                      navigateToPage(currentPage - 1)
                    }
                  }}
                />
              </PaginationItem>

              {paginationPages.map((page, idx) => (
                <PaginationItem key={page === "ellipsis" ? `ellipsis-${idx}` : page}>
                  {page === "ellipsis" ? (
                    <PaginationEllipsis />
                  ) : (
                    <PaginationLink
                      isActive={page === currentPage}
                      disabled={isLoading}
                      onClick={() => {
                        if (!isLoading && page !== currentPage) {
                          navigateToPage(page)
                        }
                      }}
                    >
                      {page}
                    </PaginationLink>
                  )}
                </PaginationItem>
              ))}

              <PaginationItem>
                <PaginationNext
                  disabled={currentPage >= totalPages || isLoading}
                  onClick={() => {
                    if (currentPage < totalPages && !isLoading) {
                      navigateToPage(currentPage + 1)
                    }
                  }}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      )}

      {/* 4. Delete Comment Confirmation Dialog */}
      <Dialog
        open={Boolean(deleteCommentTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteCommentTarget(null)
        }}
      >
        <DialogContent size="m" className="p-5 sm:p-6">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold text-(--color-negative-vibrant)">
              <IconTrash className="size-4" />
              {t("deleteCommentTitle")}
            </DialogTitle>
            <DialogDescription className="text-xs text-(--color-grey-vibrant)">
              Are you sure you want to delete this comment? Deleting the comment will also permanently remove any owner replies attached to it, and a notification will be sent to the commentator informing them their comment was removed.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex justify-end gap-2 pt-3">
            <Button type="button" variant="outline" size="s" onClick={() => setDeleteCommentTarget(null)} disabled={isDeletingComment}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" size="s" onClick={handleConfirmDeleteComment} disabled={isDeletingComment}>
              {isDeletingComment ? (
                <>
                  <IconLoader2 className="size-3.5 animate-spin" />
                  <span>{t("deleting")}</span>
                </>
              ) : (
                <span>{t("deleteCommentTitle")}</span>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 5. Delete Reply Confirmation Dialog */}
      <Dialog
        open={Boolean(deleteReplyTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteReplyTarget(null)
        }}
      >
        <DialogContent size="m" className="p-5 sm:p-6">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold text-(--color-negative-vibrant)">
              <IconTrash className="size-4" />
              {t("deleteReplyTitle")}
            </DialogTitle>
            <DialogDescription className="text-xs text-(--color-grey-vibrant)">{t("deleteReplyConfirm")}</DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex justify-end gap-2 pt-3">
            <Button type="button" variant="outline" size="s" onClick={() => setDeleteReplyTarget(null)} disabled={isDeletingReply}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" size="s" onClick={handleConfirmDeleteReply} disabled={isDeletingReply}>
              {isDeletingReply ? (
                <>
                  <IconLoader2 className="size-3.5 animate-spin" />
                  <span>{t("deleting")}</span>
                </>
              ) : (
                <span>{t("deleteReplyTitle")}</span>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
