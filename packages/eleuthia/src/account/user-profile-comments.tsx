"use client"

import React, { useState, useEffect, useCallback, useRef } from "react"
import { useTranslations } from "next-intl"
import Link from "next/link"
import Image from "next/image"
import { useSession } from "@NamelessLiberty/eleuthia/context/session-context"
import { toast } from "@NamelessLiberty/hephaestus"
import { IconCornerDownRight, IconTrash, IconPencil, IconEye, IconEyeOff, IconCrown, IconSend, IconCheck, IconLoader2, IconMessages, IconLock, IconClock } from "@NamelessLiberty/hephaestus/icons"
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
  Markdown,
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
  Switch,
  Textarea,
  cn,
} from "@NamelessLiberty/hephaestus"
import { getDisplayNameStyleCss, getDisplayNameEffectClasses, type UserProfileCustomization, type DisplayNameStyle } from "@NamelessLiberty/shared"

export interface CommentAuthor {
  id: string
  username: string
  displayName: string | null
  avatarUrl: string | null
  avatarFrame: string | null
  bannerUrl?: string | null
  nameplateUrl?: string | null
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

export interface ProfileCommentItem {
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

export interface UserProfileCommentsProps {
  username: string
  userId?: string
  isOwner: boolean
  pageSize?: number
}

function isValidFrameUrl(url?: string | null): url is string {
  if (!url || typeof url !== "string") return false
  const trimmed = url.trim()
  return trimmed !== "" && trimmed !== "none" && (trimmed.startsWith("/") || trimmed.startsWith("http") || trimmed.startsWith("data:"))
}

function formatCommentDate(
  dateStr: string | Date,
  t: (key: string, values?: Record<string, any>) => string
): {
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

    if (diffSec < 45) return { relative: t("time.justNow"), full }
    if (diffMin < 60) return { relative: t("time.minutesAgo", { count: diffMin }), full }
    if (diffHour < 24) return { relative: t("time.hoursAgo", { count: diffHour }), full }
    if (diffDay < 7) return { relative: t("time.daysAgo", { count: diffDay }), full }
    return {
      relative: d.toLocaleDateString(undefined, { dateStyle: "medium" }),
      full,
    }
  } catch {
    const fallback = String(dateStr)
    return { relative: fallback, full: fallback }
  }
}

export function UserProfileComments({ username, userId, isOwner, pageSize = 4 }: UserProfileCommentsProps): React.JSX.Element {
  const t = useTranslations("eleuthia.profile.comments")
  const { data: session, status } = useSession()
  const isAuthenticated = status === "authenticated" && Boolean(session?.user?.id)

  const [comments, setComments] = useState<ProfileCommentItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalComments, setTotalComments] = useState(0)
  const [totalPages, setTotalPages] = useState(1)

  const [commentText, setCommentText] = useState("")
  const [isSpoiler, setIsSpoiler] = useState(false)
  const [isSubmittingComment, setIsSubmittingComment] = useState(false)
  const [revealedSpoilers, setRevealedSpoilers] = useState<Set<string>>(new Set())

  const [replyingToId, setReplyingToId] = useState<string | null>(null)
  const [replyText, setReplyText] = useState("")
  const [isSubmittingReply, setIsSubmittingReply] = useState(false)

  const [editingReplyId, setEditingReplyId] = useState<string | null>(null)
  const [editReplyText, setEditReplyText] = useState("")
  const [isSavingEditReply, setIsSavingEditReply] = useState(false)

  const [deleteCommentTarget, setDeleteCommentTarget] = useState<ProfileCommentItem | null>(null)
  const [isDeletingComment, setIsDeletingComment] = useState(false)

  const [deleteReplyTarget, setDeleteReplyTarget] = useState<CommentReply | null>(null)
  const [isDeletingReply, setIsDeletingReply] = useState(false)

  const isFetchingRef = useRef(false)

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

        const res = await elysia.eleuthia.comments.user({ userId: targetId }).get({
          query: {
            page: pageToFetch,
            limit: pageSize,
          },
        })

        if (!res.error && res.data?.success && Array.isArray(res.data.comments)) {
          setComments(res.data.comments as any)
          const pagination = res.data.pagination
          if (pagination) {
            setTotalComments(pagination.total ?? 0)
            setTotalPages(Math.max(1, pagination.totalPages ?? 1))
          }
        }
      } catch (err) {
        console.error("[UserProfileComments] Error fetching comments:", err)
      } finally {
        setIsLoading(false)
        isFetchingRef.current = false
      }
    },
    [getTargetUserId, pageSize]
  )

  useEffect(() => {
    setIsLoading(true)
    fetchComments(currentPage)
  }, [currentPage, fetchComments])

  const toggleSpoiler = (commentId: string) => {
    setRevealedSpoilers((prev) => {
      const next = new Set(prev)
      if (next.has(commentId)) next.delete(commentId)
      else next.add(commentId)
      return next
    })
  }

  // Rate limiting countdown
  const [rateLimitSeconds, setRateLimitSeconds] = useState<number | null>(null)
  const rateLimitTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const startRateLimitCountdown = (seconds: number) => {
    if (rateLimitTimerRef.current) clearInterval(rateLimitTimerRef.current)
    setRateLimitSeconds(seconds)
    toast.error(t("rateLimitError", { seconds }))

    let remaining = seconds
    rateLimitTimerRef.current = setInterval(() => {
      remaining -= 1
      if (remaining <= 0) {
        if (rateLimitTimerRef.current) clearInterval(rateLimitTimerRef.current)
        setRateLimitSeconds(null)
      } else {
        setRateLimitSeconds(remaining)
      }
    }, 1000)
  }

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!commentText.trim() || !isAuthenticated) return

    if (rateLimitSeconds) {
      toast.error(t("rateLimitError", { seconds: rateLimitSeconds }))
      return
    }

    setIsSubmittingComment(true)
    try {
      const targetId = await getTargetUserId()
      if (!targetId) return

      const res = await elysia.eleuthia.comments.user({ userId: targetId }).post({
        content: commentText.trim(),
        isSpoiler,
      })

      if (res.status === 429) {
        startRateLimitCountdown(60)
        return
      }

      if (!res.error && res.data?.success) {
        setCommentText("")
        setIsSpoiler(false)
        toast.success(t("commentPosted"))
        if (currentPage === 1) {
          fetchComments(1)
        } else {
          setCurrentPage(1)
        }
      } else {
        const rawErr = (res.error as any)?.value?.message || (res.error as any)?.message
        toast.error(rawErr || t("commentPostFailed"))
      }
    } catch {
      toast.error(t("commentPostFailed"))
    } finally {
      setIsSubmittingComment(false)
    }
  }

  const handlePostReply = async (commentId: string) => {
    if (!replyText.trim()) return
    setIsSubmittingReply(true)
    try {
      const res = await elysia.eleuthia.comments({ commentId }).reply.post({ content: replyText.trim() })

      const createdReply = res.data?.reply || (res.data as any)?.data
      if (!res.error && res.data?.success && createdReply) {
        setComments((prev) => prev.map((c) => (c.id === commentId ? { ...c, reply: createdReply as any } : c)))
        setReplyingToId(null)
        setReplyText("")
        toast.success(t("replyPosted"))
      } else {
        toast.error(t("replyPostFailed"))
      }
    } catch {
      toast.error(t("replyPostFailed"))
    } finally {
      setIsSubmittingReply(false)
    }
  }

  const handleSaveEditReply = async (commentId: string) => {
    if (!editReplyText.trim()) return
    setIsSavingEditReply(true)
    try {
      const res = await elysia.eleuthia.comments({ commentId }).reply({ replyId: editingReplyId! }).patch({ content: editReplyText.trim() })

      const updatedReply = res.data?.reply || (res.data as any)?.data
      if (!res.error && res.data?.success && updatedReply) {
        setComments((prev) => prev.map((c) => (c.id === commentId ? { ...c, reply: updatedReply as any } : c)))
        setEditingReplyId(null)
        setEditReplyText("")
        toast.success(t("replyUpdated"))
      } else {
        toast.error(t("replyUpdateFailed"))
      }
    } catch {
      toast.error(t("replyUpdateFailed"))
    } finally {
      setIsSavingEditReply(false)
    }
  }

  const handleConfirmDeleteReply = async () => {
    if (!deleteReplyTarget) return
    setIsDeletingReply(true)
    try {
      const res = await elysia.eleuthia.comments({ commentId: deleteReplyTarget.commentId }).reply({ replyId: deleteReplyTarget.id }).delete()

      if (!res.error) {
        setComments((prev) => prev.map((c) => (c.id === deleteReplyTarget.commentId ? { ...c, reply: null } : c)))
        toast.success(t("replyDeleted"))
        setDeleteReplyTarget(null)
      } else {
        toast.error(t("replyDeleteFailed"))
      }
    } catch {
      toast.error(t("replyDeleteFailed"))
    } finally {
      setIsDeletingReply(false)
    }
  }

  const handleConfirmDeleteComment = async () => {
    if (!deleteCommentTarget) return
    setIsDeletingComment(true)
    try {
      const res = await elysia.eleuthia.comments({ commentId: deleteCommentTarget.id }).delete()

      if (!res.error) {
        toast.success(t("commentDeleted"))
        setDeleteCommentTarget(null)
        fetchComments(currentPage)
      } else {
        toast.error(t("commentDeleteFailed"))
      }
    } catch {
      toast.error(t("commentDeleteFailed"))
    } finally {
      setIsDeletingComment(false)
    }
  }

  const [isFocused, setIsFocused] = useState(false)
  const isInputActive = isFocused || Boolean(commentText.trim()) || isSpoiler

  return (
    <div className="space-y-4">
      {/* Header & Post Form */}
      <div className="rounded-2xl p-4 shadow-xs border border-(--border)/60 bg-(--surface)/60">
        <div className="mb-3 flex items-center justify-between">
          <div className="gap-2 flex items-center">
            <IconMessages className="size-4 text-(--color-primary-vibrant)" />
            <h3 className="text-sm font-bold font-heading text-(--foreground)">{t("title")}</h3>
          </div>
          <span className="text-xs font-semibold text-(--color-grey-vibrant)">{totalComments === 1 ? t("commentCountSingular", { count: totalComments }) : t("commentCountPlural", { count: totalComments })}</span>
        </div>

        {isAuthenticated ? (
          <form onSubmit={handlePostComment} className="space-y-2.5">
            <Textarea
              placeholder={t("commentPlaceholder", { username })}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              onFocus={() => setIsFocused(true)}
              onBlur={() => {
                if (!commentText.trim() && !isSpoiler) {
                  setIsFocused(false)
                }
              }}
              rows={isInputActive ? 3 : 1}
              className="text-xs w-full resize-none border-(--border)/60 bg-(--accent)/20 shadow-none transition-all duration-200 placeholder:text-(--color-grey-vibrant)/60"
              maxLength={5000}
              disabled={isSubmittingComment}
            />

            {isInputActive && (
              <div className="animate-in gap-2 pt-1 fade-in-50 flex flex-wrap items-center justify-between duration-200">
                <label className="gap-1.5 text-xs font-medium flex cursor-pointer items-center text-(--color-grey-vibrant) select-none hover:text-(--foreground)">
                  <Switch checked={isSpoiler} onCheckedChange={setIsSpoiler} disabled={isSubmittingComment} />
                  <div className="gap-1 flex items-center">
                    {isSpoiler ? <IconEyeOff className="size-3.5 text-destructive" /> : <IconEye className="size-3.5" />}
                    <span className={cn(isSpoiler && "font-semibold text-destructive")}>{t("markAsSpoiler")}</span>
                  </div>
                </label>

                <div className="gap-2 flex items-center">
                  <Button
                    type="button"
                    variant="ghost"
                    size="s"
                    onClick={() => {
                      setCommentText("")
                      setIsSpoiler(false)
                      setIsFocused(false)
                    }}
                    disabled={isSubmittingComment}
                    className="h-7 rounded-xl px-2.5 text-xs cursor-pointer text-(--color-grey-vibrant) hover:text-(--foreground)"
                  >
                    {t("cancel")}
                  </Button>

                  <Button type="submit" variant="primary" size="s" disabled={isSubmittingComment || !commentText.trim() || Boolean(rateLimitSeconds)} className="h-7 gap-1.5 rounded-xl px-3 text-xs shadow-xs cursor-pointer">
                    {isSubmittingComment ? (
                      <>
                        <IconLoader2 className="size-3.5 animate-spin" />
                        <span>{t("posting")}</span>
                      </>
                    ) : rateLimitSeconds ? (
                      <>
                        <IconClock className="size-3.5 animate-pulse" />
                        <span>{t("waitSeconds", { seconds: rateLimitSeconds })}</span>
                      </>
                    ) : (
                      <>
                        <IconSend className="size-3.5" />
                        <span>{t("postComment")}</span>
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}
          </form>
        ) : (
          <div className="gap-2 rounded-xl py-3 text-xs flex items-center justify-center border border-dashed border-(--border)/60 text-(--color-grey-vibrant)">
            <IconLock className="size-3.5" />
            <span>{t("signInToComment", { username })}</span>
          </div>
        )}
      </div>

      {/* Comments List */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse gap-3 rounded-2xl p-4 flex items-start border border-(--border)/40 bg-(--surface)/30">
              <div className="size-9 shrink-0 rounded-full bg-(--accent)/70" />
              <div className="space-y-2 flex-1">
                <div className="h-3 w-32 rounded bg-(--accent)/60" />
                <div className="h-3 rounded w-3/4 bg-(--accent)/40" />
              </div>
            </div>
          ))}
        </div>
      ) : comments.length === 0 ? (
        <div className="gap-1.5 rounded-2xl py-8 flex flex-col items-center justify-center border border-dashed border-(--border)/60 bg-(--surface)/20 text-center">
          <IconMessages className="size-6 text-(--color-grey-vibrant)/40" />
          <p className="text-xs font-medium text-(--color-grey-vibrant)">{t("empty")}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {comments.map((comment) => {
            const isRevealed = revealedSpoilers.has(comment.id)
            const commentDate = formatCommentDate(comment.createdAt, t)
            const authorStyle = getDisplayNameStyleCss(comment.author.displayNameStyle ?? undefined)
            const authorEffect = getDisplayNameEffectClasses(comment.author.displayNameStyle?.effect ?? undefined)
            const authorName = comment.author.displayName || comment.author.username
            const authorInitial = authorName.charAt(0).toUpperCase()
            const hasAuthorFrame = isValidFrameUrl(comment.author.avatarFrame)
            const isCommentAuthor = session?.user?.id === comment.authorId
            const canDeleteComment = isOwner || isCommentAuthor

            const reply = comment.reply
            const replyDate = reply ? formatCommentDate(reply.createdAt, t) : null
            const replyAuthorName = reply ? reply.author.displayName || reply.author.username : ""

            return (
              <div key={comment.id} className="rounded-2xl p-4 shadow-xs relative overflow-hidden border border-(--border)/50 bg-(--surface)/50">
                {/* Comment author info row */}
                <div className="gap-3 flex items-start justify-between">
                  <div className="gap-3 flex items-start">
                    <Link href={`/eleuthia/users/${comment.author.id}`} className="group relative flex shrink-0 cursor-pointer items-center justify-center rounded-full">
                      <Avatar className="size-9 border border-(--border)/60">
                        {comment.author.avatarUrl ? <AvatarImage src={comment.author.avatarUrl} alt={authorName} /> : null}
                        <AvatarFallback className="text-xs font-bold bg-(--color-primary-vibrant)/15 text-(--color-primary-vibrant) uppercase">{authorInitial}</AvatarFallback>
                      </Avatar>
                      {hasAuthorFrame && (
                        <div className="-inset-1 size-11 pointer-events-none absolute z-10 max-w-none select-none">
                          <Image src={comment.author.avatarFrame!} alt={t("frameAlt")} fill sizes="44px" unoptimized className="object-contain" />
                        </div>
                      )}
                    </Link>

                    <div>
                      <div className="gap-1.5 flex flex-wrap items-center">
                        <Link href={`/eleuthia/users/${comment.author.id}`} className={cn("text-xs font-bold hover:underline", authorEffect)} style={authorStyle}>
                          {authorName}
                        </Link>
                        {comment.author.username.toLowerCase() === username.toLowerCase() && (
                          <Badge className="h-4 gap-0.5 border-amber-500/30 bg-amber-500/10 px-1 font-bold text-amber-400 text-[8px]">
                            <IconCrown className="size-2.5" />
                            <span>{t("ownerBadge")}</span>
                          </Badge>
                        )}
                        <span className="text-[10px] text-(--color-grey-vibrant)" title={commentDate.full}>
                          • {commentDate.relative}
                        </span>
                      </div>
                      <span className="font-mono text-[10px] text-(--color-grey-vibrant)">@{comment.author.username}</span>
                    </div>
                  </div>

                  {/* Actions (Delete for owner/author) */}
                  {canDeleteComment && (
                    <button
                      type="button"
                      onClick={() => setDeleteCommentTarget(comment)}
                      className="hover:text-destructive cursor-pointer text-(--color-grey-vibrant) opacity-60 transition-opacity hover:opacity-100"
                      title={t("deleteCommentTitle")}
                    >
                      <IconTrash className="size-3.5" />
                    </button>
                  )}
                </div>

                {/* Comment body */}
                <div className="mt-2.5 pl-12 text-xs leading-relaxed text-(--foreground)">
                  {comment.isSpoiler && !isRevealed ? (
                    <div
                      onClick={() => toggleSpoiler(comment.id)}
                      className="rounded-xl border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive hover:bg-destructive/15 flex cursor-pointer items-center justify-between border transition-colors select-none"
                    >
                      <div className="gap-1.5 flex items-center">
                        <IconEyeOff className="size-3.5" />
                        <span>{t("spoilerWarning")}</span>
                      </div>
                      <span className="text-[10px] underline">{t("reveal")}</span>
                    </div>
                  ) : (
                    <div>
                      <Markdown content={comment.content} size="xs" />
                      {comment.isSpoiler && (
                        <button type="button" onClick={() => toggleSpoiler(comment.id)} className="mt-1.5 gap-1 flex cursor-pointer items-center text-[10px] text-(--color-grey-vibrant) hover:text-(--foreground)">
                          <IconEye className="size-3" />
                          <span>{t("hideSpoiler")}</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Owner Reply Section */}
                {reply ? (
                  <div className="mt-3 ml-8 rounded-xl p-3 border border-(--border)/40 bg-(--accent)/20">
                    <div className="gap-2 flex items-start justify-between">
                      <div className="gap-2 flex items-center">
                        <IconCornerDownRight className="size-3.5 text-(--color-primary-vibrant)" />
                        <span className="text-xs font-bold text-(--foreground)">{replyAuthorName}</span>
                        <Badge className="h-3.5 border-amber-500/30 bg-amber-500/10 px-1 font-bold text-amber-400 text-[8px]">{t("ownerReplyBadge")}</Badge>
                        <span className="text-[10px] text-(--color-grey-vibrant)" title={replyDate?.full}>
                          • {replyDate?.relative}
                        </span>
                      </div>

                      {isOwner && (
                        <div className="gap-1 flex items-center">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingReplyId(reply.id)
                              setEditReplyText(reply.content)
                            }}
                            className="cursor-pointer text-(--color-grey-vibrant) hover:text-(--foreground)"
                            title={t("editReplyTitle")}
                          >
                            <IconPencil className="size-3" />
                          </button>
                          <button type="button" onClick={() => setDeleteReplyTarget(reply)} className="hover:text-destructive cursor-pointer text-(--color-grey-vibrant)" title={t("deleteReplyTitle")}>
                            <IconTrash className="size-3" />
                          </button>
                        </div>
                      )}
                    </div>

                    {editingReplyId === reply.id ? (
                      <div className="mt-2 space-y-2">
                        <Textarea value={editReplyText} onChange={(e) => setEditReplyText(e.target.value)} rows={2} className="text-xs min-h-[40px]" />
                        <div className="gap-1.5 flex justify-end">
                          <Button variant="ghost" size="s" onClick={() => setEditingReplyId(null)} className="h-6 text-[10px]">
                            {t("cancel")}
                          </Button>
                          <Button variant="primary" size="s" disabled={isSavingEditReply || !editReplyText.trim()} onClick={() => handleSaveEditReply(comment.id)} className="h-6 text-[10px]">
                            {t("save")}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-1.5 text-xs text-(--foreground)">
                        <Markdown content={reply.content} size="xs" />
                      </div>
                    )}
                  </div>
                ) : isOwner && replyingToId !== comment.id ? (
                  <div className="mt-2 pl-12">
                    <button
                      type="button"
                      onClick={() => {
                        setReplyingToId(comment.id)
                        setReplyText("")
                      }}
                      className="gap-1 font-semibold flex cursor-pointer items-center text-[11px] text-(--color-primary-vibrant) hover:underline"
                    >
                      <IconCornerDownRight className="size-3" />
                      <span>{t("replyToComment")}</span>
                    </button>
                  </div>
                ) : isOwner && replyingToId === comment.id ? (
                  <div className="mt-3 ml-8 space-y-2 rounded-xl p-3 border border-(--color-primary-vibrant)/30 bg-(--color-primary-vibrant)/5">
                    <Textarea placeholder={t("replyPlaceholder")} value={replyText} onChange={(e) => setReplyText(e.target.value)} rows={2} className="text-xs min-h-[44px]" />
                    <div className="gap-2 flex justify-end">
                      <Button variant="ghost" size="s" onClick={() => setReplyingToId(null)} className="h-7 text-xs">
                        {t("cancel")}
                      </Button>
                      <Button variant="primary" size="s" disabled={isSubmittingReply || !replyText.trim()} onClick={() => handlePostReply(comment.id)} className="h-7 gap-1 text-xs">
                        <IconSend className="size-3" />
                        <span>{t("reply")}</span>
                      </Button>
                    </div>
                  </div>
                ) : null}
              </div>
            )
          })}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="pt-2 flex justify-center">
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} disabled={currentPage <= 1} />
                  </PaginationItem>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                    <PaginationItem key={p}>
                      <PaginationLink isActive={currentPage === p} onClick={() => setCurrentPage(p)}>
                        {p}
                      </PaginationLink>
                    </PaginationItem>
                  ))}
                  <PaginationItem>
                    <PaginationNext onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))} disabled={currentPage >= totalPages} />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </div>
      )}

      {/* Delete Comment Confirmation Dialog */}
      <Dialog open={Boolean(deleteCommentTarget)} onOpenChange={(open) => !open && setDeleteCommentTarget(null)}>
        <DialogContent size="m" className="p-4 sm:p-5">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold">{t("deleteCommentDialogTitle")}</DialogTitle>
            <DialogDescription className="text-xs text-(--color-grey-vibrant)">{t("deleteCommentDialogDesc")}</DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 gap-2 flex">
            <Button type="button" variant="ghost" size="s" onClick={() => setDeleteCommentTarget(null)}>
              {t("cancel")}
            </Button>
            <Button type="button" variant="destructive" size="s" disabled={isDeletingComment} onClick={handleConfirmDeleteComment}>
              {isDeletingComment ? t("deleting") : t("delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Reply Confirmation Dialog */}
      <Dialog open={Boolean(deleteReplyTarget)} onOpenChange={(open) => !open && setDeleteReplyTarget(null)}>
        <DialogContent size="m" className="p-4 sm:p-5">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold">{t("deleteReplyDialogTitle")}</DialogTitle>
            <DialogDescription className="text-xs text-(--color-grey-vibrant)">{t("deleteReplyDialogDesc")}</DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 gap-2 flex">
            <Button type="button" variant="ghost" size="s" onClick={() => setDeleteReplyTarget(null)}>
              {t("cancel")}
            </Button>
            <Button type="button" variant="destructive" size="s" disabled={isDeletingReply} onClick={handleConfirmDeleteReply}>
              {isDeletingReply ? t("deleting") : t("delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
