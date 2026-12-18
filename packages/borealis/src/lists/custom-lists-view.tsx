"use client"

import React, { useState, useEffect, useCallback, useMemo } from "react"
import Link from "next/link"
import Image from "next/image"
import { useSession } from "@NamelessLiberty/eleuthia/context/session-context"
import { matchesAnyFuzzy } from "../lib/fuzzy-search"
import {
  IconListDetails,
  IconPlus,
  IconLock,
  IconWorld,
  IconTrash,
  IconChevronRight,
  IconChevronUp,
  IconChevronDown,
  IconSearch,
  IconLoader2,
  IconUsers,
  IconUserPlus,
  IconArrowsSort,
  IconGripVertical,
  IconMessageCircle,
  IconChartBar,
  IconClockHour4,
  IconCheck,
  IconX,
  IconEdit,
  IconStar,
  IconArrowLeft,
  IconStack2,
  IconClock,
  IconCalendarEvent,
  IconChartDots,
  IconDeviceTv,
  IconBook2,
  IconMovie,
  IconDeviceGamepad,
  IconBook,
  IconMusic,
} from "@NamelessLiberty/hephaestus/icons"
import { Badge, Button, Card, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, Input, ProfileBanner, Progress, Separator, cn, toast } from "@NamelessLiberty/hephaestus"
import { elysia, API_URL } from "@/lib/elysia"
import { getMediaDetailHref } from "@NamelessLiberty/borealis/lib/media-routes"
import { getDisplayNameEffectClasses, getDisplayNameStyleCss, type UserProfileCustomization } from "@NamelessLiberty/shared"
import { BorealisCard, BorealisCardGroup, MultiSelectFilterPopover } from "@NamelessLiberty/borealis"
import { ActivityFeed, type ActivityItem } from "../activity"
import { ScoreDistributionChart } from "./stats/score-distribution-chart"
import { YearTimelineChart } from "./stats/year-timeline-chart"
import { GenreStudioBreakdown } from "./stats/genre-studio-breakdown"
import { FormatCountryDistribution } from "./stats/format-country-distribution"
import { useTranslations } from "next-intl"

export interface CustomListsViewProps {
  username: string
  userId?: string
  initialProfile?: UserProfileCustomization | null
}

export type CustomListTab = "list" | "comments" | "stats" | "activity"

export interface CustomListItem {
  id: string
  userId: string
  name: string
  description: string | null
  isPrivate: boolean
  isDefault: boolean
  coverImage: string | null
  covers?: string[]
  order: number
  entriesCount: number
  role?: "OWNER" | "EDITOR" | "VIEWER"
  isOwner?: boolean
  owner?: {
    id: string
    username: string
    displayName: string | null
    avatarUrl: string | null
  } | null
  createdAt: string
  updatedAt: string
}

export interface CustomListEntryItem {
  entry: {
    id: string
    listId: string
    mediaType: string
    mediaId: number
    order: number
    customNotes: string | null
    addedAt: string
  }
  media: any
}

export interface CollaboratorItem {
  id: string
  userId: string
  role: "EDITOR" | "VIEWER"
  createdAt: string
  user: {
    id: string
    username: string
    displayName: string | null
    avatarUrl: string | null
  }
}

export interface CustomListCommentItem {
  id: string
  listOwnerId: string
  customListId: string
  authorId: string
  content: string
  isSpoiler: boolean
  createdAt: string
  updatedAt: string
  author: {
    id: string
    username: string
    displayName: string | null
    avatarUrl: string | null
  }
}

export type CustomListActivityItem = ActivityItem

const MEDIA_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  ANIME: IconDeviceTv,
  MANGA: IconBook2,
  MOVIE: IconMovie,
  TV: IconDeviceTv,
  GAME: IconDeviceGamepad,
  BOOK: IconBook,
  MUSIC: IconMusic,
}

let inflightPlaylistsPromise: Promise<any> | null = null

export function CustomListCoverBanner({ covers, fallbackImage, count, name }: { covers?: string[]; fallbackImage?: string | null; count?: number; name?: string }) {
  const validCovers = (covers ?? []).filter(Boolean)

  if (validCovers.length >= 2) {
    const sliceCovers = validCovers.slice(0, 5)
    return (
      <div className="bg-zinc-950 relative size-full overflow-hidden">
        <div className="relative flex size-full scale-115 -skew-x-14">
          {sliceCovers.map((c, i) => (
            <div key={i} className={cn("border-black relative h-full flex-1 overflow-hidden border-e-[2.5px]", i === 0 && "-ms-4", i === sliceCovers.length - 1 && "-me-4 border-e-0")}>
              <div className="relative size-full scale-135 skew-x-14">
                <Image src={c} alt="" fill sizes="(max-width: 768px) 50vw, 25vw" className="object-cover object-center" />
              </div>
            </div>
          ))}
        </div>
        <div className="inset-0 from-black/85 via-black/20 pointer-events-none absolute bg-gradient-to-t to-transparent" />
        {count !== undefined && count > 0 && <div className="end-2 bottom-2 rounded border-white/10 bg-black/80 px-2 py-0.5 font-bold text-white/95 backdrop-blur-md absolute z-10 border font-mono text-[10px] shadow-md">{count}</div>}
      </div>
    )
  }

  if (validCovers.length === 1 || fallbackImage) {
    const src = validCovers[0] || fallbackImage!
    return (
      <div className="bg-zinc-950 relative size-full overflow-hidden">
        <Image src={src} alt={name || "Custom list cover"} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover transition-transform duration-300 group-hover:scale-105" />
        <div className="inset-0 from-black/80 via-black/20 pointer-events-none absolute bg-gradient-to-t to-transparent" />
        {count !== undefined && count > 0 && <div className="end-2 bottom-2 rounded bg-black/70 px-1.5 py-0.5 font-bold text-white/90 backdrop-blur-md absolute z-10 font-mono text-[10px]">{count}</div>}
      </div>
    )
  }

  return (
    <div className="flex size-full items-center justify-center bg-(--accent)/40 text-(--color-grey-vibrant)/40 transition-colors group-hover:text-(--color-primary-vibrant)">
      <IconListDetails className="size-10 stroke-[1.5]" />
    </div>
  )
}

export function CustomListsView({ username, userId, initialProfile }: CustomListsViewProps): React.JSX.Element {
  const tUi = useTranslations("borealis.customLists")
  const { data: session } = useSession()
  const isPageOwner = Boolean((userId && session?.user?.id === userId) || session?.user?.username === username)

  // Navigation & Lists State
  const [lists, setLists] = useState<CustomListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedList, setSelectedList] = useState<CustomListItem | null>(null)
  const [activeTab, setActiveTab] = useState<CustomListTab>("list")
  const [overviewSearchQuery, setOverviewSearchQuery] = useState("")

  // Entries State
  const [entries, setEntries] = useState<CustomListEntryItem[]>([])
  const [entriesLoading, setEntriesLoading] = useState(false)
  const [entrySearchQuery, setEntrySearchQuery] = useState("")
  const [selectedMediaTypes, setSelectedMediaTypes] = useState<string[]>([])
  const [sortBy, setSortBy] = useState<"order" | "title" | "addedAt">("order")

  // Edit Mode State (Reordering & Metadata Editing)
  const [isEditMode, setIsEditMode] = useState(false)
  const [reorderedEntries, setReorderedEntries] = useState<CustomListEntryItem[]>([])
  const [editName, setEditName] = useState("")
  const [editDescription, setEditDescription] = useState("")
  const [editIsPrivate, setEditIsPrivate] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null)

  // Collaborators State
  const [collaboratorsDialogOpen, setCollaboratorsDialogOpen] = useState(false)
  const [collaborators, setCollaborators] = useState<CollaboratorItem[]>([])
  const [collaboratorsLoading, setCollaboratorsLoading] = useState(false)
  const [collabSearchUsername, setCollabSearchUsername] = useState("")
  const [collabRole, setCollabRole] = useState<"EDITOR" | "VIEWER">("EDITOR")
  const [invitingCollab, setInvitingCollab] = useState(false)

  // Comments State
  const [comments, setComments] = useState<CustomListCommentItem[]>([])
  const [commentsLoading, setCommentsLoading] = useState(false)
  const [newCommentText, setNewCommentText] = useState("")
  const [newCommentSpoiler, setNewCommentSpoiler] = useState(false)
  const [submittingComment, setSubmittingComment] = useState(false)

  // Create List Dialog State
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [newListName, setNewListName] = useState("")
  const [newListDescription, setNewListDescription] = useState("")
  const [newListIsPrivate, setNewListIsPrivate] = useState(false)
  const [creating, setCreating] = useState(false)

  // Permissions for currently selected list
  const isListOwner = Boolean(selectedList && selectedList.isOwner !== false && (selectedList.userId === session?.user?.id || (isPageOwner && selectedList.role !== "EDITOR" && selectedList.role !== "VIEWER")))
  const canEditList = Boolean(isListOwner || selectedList?.role === "EDITOR")

  // ---------------------------------------------------------------------------
  // URL Param Sync: ?list=<listId>
  // ---------------------------------------------------------------------------
  const updateUrlParam = useCallback((listId: string | null) => {
    if (typeof window === "undefined") return
    const url = new URL(window.location.href)
    if (listId) {
      url.searchParams.set("list", listId)
    } else {
      url.searchParams.delete("list")
    }
    window.history.pushState({}, "", url.toString())
  }, [])

  // ---------------------------------------------------------------------------
  // Data Fetching: Lists
  // ---------------------------------------------------------------------------
  const fetchLists = useCallback(async (force = false) => {
    setLoading(true)
    try {
      if (force) {
        inflightPlaylistsPromise = null
      }
      if (!inflightPlaylistsPromise) {
        inflightPlaylistsPromise = elysia.borealis.playlists.get().finally(() => {
          setTimeout(() => {
            inflightPlaylistsPromise = null
          }, 400)
        })
      }
      const { data, error } = await inflightPlaylistsPromise
      if (!error && (data as any)?.playlists) {
        const fetchedLists: CustomListItem[] = (data as any).playlists
        setLists(fetchedLists)

        // Check if URL has ?list=<id> parameter
        if (typeof window !== "undefined") {
          const params = new URLSearchParams(window.location.search)
          const listIdParam = params.get("list")
          if (listIdParam) {
            const matched = fetchedLists.find((l) => l.id === listIdParam)
            if (matched) {
              setSelectedList(matched)
            }
          }
        }
      }
    } catch {
      toast.error("Failed to load custom lists")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchLists()
  }, [fetchLists])

  // Handle browser popstate navigation
  useEffect(() => {
    const onPopState = () => {
      const params = new URLSearchParams(window.location.search)
      const listIdParam = params.get("list")
      if (listIdParam) {
        const matched = lists.find((l) => l.id === listIdParam)
        if (matched) {
          setSelectedList(matched)
          return
        }
      }
      setSelectedList(null)
    }
    window.addEventListener("popstate", onPopState)
    return () => window.removeEventListener("popstate", onPopState)
  }, [lists])

  // ---------------------------------------------------------------------------
  // Select List & Back Handlers
  // ---------------------------------------------------------------------------
  const handleSelectList = (list: CustomListItem) => {
    setSelectedList(list)
    setIsEditMode(false)
    updateUrlParam(list.id)
  }

  const handleBackToOverview = () => {
    setSelectedList(null)
    setIsEditMode(false)
    updateUrlParam(null)
  }

  // ---------------------------------------------------------------------------
  // Data Fetching: Entries for Selected List
  // ---------------------------------------------------------------------------
  const fetchEntries = useCallback(async (playlistId: string) => {
    setEntriesLoading(true)
    try {
      const { data, error } = await elysia.borealis.playlists({ playlistId }).entries.get({ query: { limit: 100 } })

      if (!error && (data as any)?.items) {
        const rawItems: CustomListEntryItem[] = (data as any).items
        setEntries(rawItems)
        setReorderedEntries(rawItems)
        setHasUnsavedChanges(false)
      }
    } catch {
      toast.error("Failed to load list entries")
    } finally {
      setEntriesLoading(false)
    }
  }, [])

  useEffect(() => {
    if (selectedList) {
      fetchEntries(selectedList.id)
      setEditName(selectedList.name)
      setEditDescription(selectedList.description || "")
      setEditIsPrivate(selectedList.isPrivate)
    }
  }, [selectedList?.id, fetchEntries])

  // ---------------------------------------------------------------------------
  // Data Fetching: Comments
  // ---------------------------------------------------------------------------
  const fetchComments = useCallback(async (playlistId: string) => {
    setCommentsLoading(true)
    try {
      const res = await fetch(`${API_URL}/borealis/playlists/${playlistId}/comments?limit=50`, {
        credentials: "include",
      })
      const json = await res.json()
      if (json?.comments) {
        setComments(json.comments)
      }
    } catch {
      toast.error("Failed to load comments")
    } finally {
      setCommentsLoading(false)
    }
  }, [])

  // ---------------------------------------------------------------------------
  // Data Fetching: Activity
  // ---------------------------------------------------------------------------
  const fetchPlaylistActivity = useCallback(
    async (page: number, limit: number) => {
      if (!selectedList?.id) {
        return {
          activities: [] as ActivityItem[],
          pagination: { hasMore: false },
        }
      }
      const { data, error } = await elysia.borealis.playlists({ playlistId: selectedList.id }).activity.get({
        query: { page, limit },
      })
      if (error || !data) {
        throw new Error((error?.value as any)?.detail || (error?.value as any)?.message || "Failed to load list activity")
      }
      return {
        activities: (data.activity || []) as ActivityItem[],
        pagination: data.pagination,
      }
    },
    [selectedList?.id]
  )

  // ---------------------------------------------------------------------------
  // Data Fetching: Collaborators
  // ---------------------------------------------------------------------------
  const fetchCollaborators = useCallback(async (playlistId: string) => {
    setCollaboratorsLoading(true)
    try {
      const res = await fetch(`${API_URL}/borealis/playlists/${playlistId}/collaborators`, {
        credentials: "include",
      })
      const json = await res.json()
      if (json?.collaborators) {
        setCollaborators(json.collaborators)
      }
    } catch {
      toast.error("Failed to load collaborators")
    } finally {
      setCollaboratorsLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!selectedList) return
    if (activeTab === "comments") {
      fetchComments(selectedList.id)
    }
  }, [activeTab, selectedList?.id, fetchComments])

  // ---------------------------------------------------------------------------
  // Create / Delete Custom List Handlers
  // ---------------------------------------------------------------------------
  const handleCreateList = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newListName.trim() || creating) return

    setCreating(true)
    try {
      const { data, error } = await elysia.borealis.playlists.post({
        name: newListName.trim(),
        description: newListDescription.trim() || undefined,
        isPrivate: newListIsPrivate,
      })

      if (error || !(data as any)?.playlist) {
        toast.error("Failed to create custom list")
        return
      }

      const created = (data as any).playlist
      setLists((prev) => [created, ...prev])
      setSelectedList(created)
      updateUrlParam(created.id)
      setCreateDialogOpen(false)
      setNewListName("")
      setNewListDescription("")
      setNewListIsPrivate(false)
      toast.success(`Created custom list "${created.name}"`)
    } catch {
      toast.error("An error occurred while creating custom list")
    } finally {
      setCreating(false)
    }
  }

  const handleDeleteList = async () => {
    if (!selectedList) return
    if (!confirm(`Are you sure you want to permanently delete "${selectedList.name}"? This cannot be undone.`)) {
      return
    }

    try {
      const res = await fetch(`${API_URL}/borealis/playlists/${selectedList.id}`, {
        method: "DELETE",
        credentials: "include",
      })
      const json = await res.json()
      if (!res.ok) {
        toast.error(json?.detail || "Failed to delete list")
        return
      }

      toast.success(`Deleted "${selectedList.name}"`)
      const remaining = lists.filter((l) => l.id !== selectedList.id)
      setLists(remaining)
      setSelectedList(null)
      updateUrlParam(null)
    } catch {
      toast.error("Failed to delete list")
    }
  }

  // ---------------------------------------------------------------------------
  // Reordering & Edit Mode Handlers
  // ---------------------------------------------------------------------------
  const handleMoveEntry = (idx: number, direction: "up" | "down") => {
    const targetIdx = direction === "up" ? idx - 1 : idx + 1
    if (targetIdx < 0 || targetIdx >= reorderedEntries.length) return

    const copy = [...reorderedEntries]
    const [moved] = copy.splice(idx, 1)
    if (!moved) return
    copy.splice(targetIdx, 0, moved)

    setReorderedEntries(copy)
    setHasUnsavedChanges(true)
  }

  const handleDragStart = (idx: number) => {
    setDraggedIdx(idx)
  }

  const handleDragOver = (e: React.DragEvent, targetIdx: number) => {
    e.preventDefault()
    if (draggedIdx === null || draggedIdx === targetIdx) return

    const copy = [...reorderedEntries]
    const [dragged] = copy.splice(draggedIdx, 1)
    if (!dragged) return
    copy.splice(targetIdx, 0, dragged)

    setDraggedIdx(targetIdx)
    setReorderedEntries(copy)
    setHasUnsavedChanges(true)
  }

  const handleDragEnd = () => {
    setDraggedIdx(null)
  }

  const handleSaveEditChanges = async () => {
    if (!selectedList || isSaving) return
    setIsSaving(true)
    try {
      // 1. Save list metadata (title, description, privacy) if changed
      const metaChanged = editName.trim() !== selectedList.name || (editDescription.trim() || null) !== selectedList.description || editIsPrivate !== selectedList.isPrivate

      if (metaChanged) {
        const patchRes = await fetch(`${API_URL}/borealis/playlists/${selectedList.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            name: editName.trim(),
            description: editDescription.trim() || null,
            isPrivate: editIsPrivate,
          }),
        })
        const patchJson = await patchRes.json()
        if (!patchRes.ok) {
          toast.error(patchJson?.detail || "Failed to update list details")
          return
        }

        const updated = patchJson.playlist
        setSelectedList(updated)
        setLists((prev) => prev.map((l) => (l.id === updated.id ? updated : l)))
      }

      // 2. Save reordered entries
      const entryIds = reorderedEntries.map((e) => e.entry.id)
      const reorderRes = await fetch(`${API_URL}/borealis/playlists/${selectedList.id}/reorder`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ entryIds }),
      })
      if (!reorderRes.ok) {
        const json = await reorderRes.json()
        toast.error(json?.detail || "Failed to save order")
        return
      }

      setEntries(reorderedEntries)
      setHasUnsavedChanges(false)
      toast.success("Saved changes")
      setIsEditMode(false)
    } catch {
      toast.error("Failed to save changes")
    } finally {
      setIsSaving(false)
    }
  }

  const handleRemoveEntry = async (item: CustomListEntryItem) => {
    if (!selectedList) return
    try {
      const res = await fetch(`${API_URL}/borealis/playlists/${selectedList.id}/entries?id=${item.entry.id}`, {
        method: "DELETE",
        credentials: "include",
      })
      if (!res.ok) {
        toast.error("Failed to remove item")
        return
      }

      setEntries((prev) => prev.filter((e) => e.entry.id !== item.entry.id))
      setReorderedEntries((prev) => prev.filter((e) => e.entry.id !== item.entry.id))
      setLists((prev) => prev.map((l) => (l.id === selectedList.id ? { ...l, entriesCount: Math.max(0, l.entriesCount - 1) } : l)))
      toast.info("Removed from list")
    } catch {
      toast.error("Failed to remove item")
    }
  }

  // ---------------------------------------------------------------------------
  // Collaborator Handlers
  // ---------------------------------------------------------------------------
  const handleOpenCollaborators = () => {
    if (!selectedList) return
    setCollaboratorsDialogOpen(true)
    fetchCollaborators(selectedList.id)
  }

  const handleAddCollaborator = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedList || !collabSearchUsername.trim() || invitingCollab) return

    setInvitingCollab(true)
    try {
      const res = await fetch(`${API_URL}/borealis/playlists/${selectedList.id}/collaborators`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          username: collabSearchUsername.trim(),
          role: collabRole,
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        toast.error(json?.detail || json?.message || "Failed to add collaborator")
        return
      }

      toast.success(json.message || `Added @${collabSearchUsername.trim()}`)
      setCollabSearchUsername("")
      fetchCollaborators(selectedList.id)
    } catch {
      toast.error("Failed to add collaborator")
    } finally {
      setInvitingCollab(false)
    }
  }

  const handleUpdateCollaboratorRole = async (collabId: string, newRole: "EDITOR" | "VIEWER") => {
    if (!selectedList) return
    try {
      const res = await fetch(`${API_URL}/borealis/playlists/${selectedList.id}/collaborators/${collabId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ role: newRole }),
      })
      if (!res.ok) {
        toast.error("Failed to update role")
        return
      }

      setCollaborators((prev) => prev.map((c) => (c.id === collabId ? { ...c, role: newRole } : c)))
      toast.success(`Role updated to ${newRole}`)
    } catch {
      toast.error("Failed to update role")
    }
  }

  const handleRemoveCollaborator = async (collabId: string, name: string) => {
    if (!selectedList) return
    try {
      const res = await fetch(`${API_URL}/borealis/playlists/${selectedList.id}/collaborators/${collabId}`, {
        method: "DELETE",
        credentials: "include",
      })
      if (!res.ok) {
        toast.error("Failed to remove collaborator")
        return
      }

      toast.success(`Removed @${name}`)
      setCollaborators((prev) => prev.filter((c) => c.id !== collabId))
    } catch {
      toast.error("Failed to remove collaborator")
    }
  }

  // ---------------------------------------------------------------------------
  // Comments Handlers
  // ---------------------------------------------------------------------------
  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedList || !newCommentText.trim() || submittingComment) return

    setSubmittingComment(true)
    try {
      const res = await fetch(`${API_URL}/borealis/playlists/${selectedList.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          content: newCommentText.trim(),
          isSpoiler: newCommentSpoiler,
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        toast.error(json?.detail || "Failed to post comment")
        return
      }

      setNewCommentText("")
      setNewCommentSpoiler(false)
      toast.success("Comment posted")
      if (json.comment) {
        setComments((prev) => [json.comment, ...prev])
      } else {
        fetchComments(selectedList.id)
      }
    } catch {
      toast.error("Failed to post comment")
    } finally {
      setSubmittingComment(false)
    }
  }

  const handleDeleteComment = async (commentId: string) => {
    if (!selectedList) return
    try {
      const res = await fetch(`${API_URL}/borealis/playlists/${selectedList.id}/comments/${commentId}`, {
        method: "DELETE",
        credentials: "include",
      })
      if (!res.ok) {
        toast.error("Failed to delete comment")
        return
      }

      toast.success("Comment deleted")
      setComments((prev) => prev.filter((c) => c.id !== commentId))
    } catch {
      toast.error("Failed to delete comment")
    }
  }

  // ---------------------------------------------------------------------------
  // Media Type Options for MultiSelectFilterPopover
  // ---------------------------------------------------------------------------
  const mediaTypeOptions = useMemo(() => {
    const counts: Record<string, number> = {}
    entries.forEach((e) => {
      const t = e.entry.mediaType.toUpperCase()
      const norm = t.includes("MUSIC") ? "MUSIC" : t
      counts[norm] = (counts[norm] || 0) + 1
    })

    return Object.entries(counts).map(([type, count]) => ({
      value: type,
      label: type.charAt(0) + type.slice(1).toLowerCase(),
      count,
    }))
  }, [entries])

  // ---------------------------------------------------------------------------
  // Filtering & Sorting of Entries
  // ---------------------------------------------------------------------------
  const currentEntries = isEditMode ? reorderedEntries : entries

  const filteredEntries = useMemo(() => {
    return currentEntries
      .filter((item) => {
        // Media type multi-select filter
        if (selectedMediaTypes.length > 0) {
          const itemType = item.entry.mediaType.toUpperCase()
          const norm = itemType.includes("MUSIC") ? "MUSIC" : itemType
          if (!selectedMediaTypes.includes(norm)) {
            return false
          }
        }

        // Search query filter
        if (entrySearchQuery.trim()) {
          return matchesAnyFuzzy(entrySearchQuery, [item.media?.titlePrimary, item.media?.titleEnglish, item.media?.titleRomaji, item.media?.artistName, item.entry.customNotes])
        }

        return true
      })
      .sort((a, b) => {
        if (isEditMode || sortBy === "order") {
          return a.entry.order - b.entry.order
        }
        if (sortBy === "title") {
          const tA = a.media?.titlePrimary || ""
          const tB = b.media?.titlePrimary || ""
          return tA.localeCompare(tB)
        }
        if (sortBy === "addedAt") {
          return new Date(b.entry.addedAt).getTime() - new Date(a.entry.addedAt).getTime()
        }
        return 0
      })
  }, [currentEntries, selectedMediaTypes, entrySearchQuery, sortBy, isEditMode])

  // ---------------------------------------------------------------------------
  // Stats Calculation for Entries in Selected List
  // ---------------------------------------------------------------------------
  const customListStats = useMemo(() => {
    const totalTitles = entries.length
    if (totalTitles === 0) return null

    let scoredCount = 0
    let totalScoreSum = 0
    const scoreMap: Record<number, number> = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
      6: 0,
      7: 0,
      8: 0,
      9: 0,
      10: 0,
    }
    let unratedCount = 0

    const mediaCounts: Record<string, number> = {}
    const releaseYears: Record<number, number> = {}
    const genresMap: Record<string, { count: number; scoreSum: number; scored: number }> = {}
    const creatorsMap: Record<string, { count: number; scoreSum: number; scored: number }> = {}
    const formatMap: Record<string, number> = {}
    const statusMap: Record<string, number> = {}
    let totalMinutes = 0

    entries.forEach((item) => {
      const type = item.entry.mediaType.toUpperCase()
      const normType = type.includes("MUSIC") ? "MUSIC" : type
      mediaCounts[normType] = (mediaCounts[normType] || 0) + 1

      // Scores
      const rawScore = item.media?.averageScore
      if (typeof rawScore === "number" && rawScore > 0) {
        const rounded = Math.min(10, Math.max(1, Math.round(rawScore > 10 ? rawScore / 10 : rawScore)))
        scoreMap[rounded] = (scoreMap[rounded] || 0) + 1
        scoredCount++
        totalScoreSum += rawScore > 10 ? rawScore / 10 : rawScore
      } else {
        unratedCount++
      }

      // Formats & Statuses
      if (item.media?.format) {
        formatMap[item.media.format] = (formatMap[item.media.format] || 0) + 1
      }
      if (item.media?.status) {
        statusMap[item.media.status] = (statusMap[item.media.status] || 0) + 1
      }

      // Year
      const year = item.media?.startDate?.year || (item.media?.releaseDate ? new Date(item.media.releaseDate).getFullYear() : null)
      if (year && year > 1950 && year < 2050) {
        releaseYears[year] = (releaseYears[year] || 0) + 1
      }

      // Duration estimate
      const episodes = item.media?.episodes || 1
      const duration = item.media?.duration || (normType === "MOVIE" ? 110 : 24)
      totalMinutes += episodes * duration

      // Genres
      if (Array.isArray(item.media?.genres)) {
        item.media.genres.forEach((g: any) => {
          const name = typeof g === "string" ? g : g?.genre?.name || g?.name
          if (name) {
            if (!genresMap[name]) genresMap[name] = { count: 0, scoreSum: 0, scored: 0 }
            genresMap[name]!.count++
            if (rawScore) {
              genresMap[name]!.scoreSum += rawScore > 10 ? rawScore / 10 : rawScore
              genresMap[name]!.scored++
            }
          }
        })
      }

      // Studios / Creators
      const creator = item.media?.artistName || item.media?.studios?.[0]?.name || null
      if (creator) {
        if (!creatorsMap[creator]) creatorsMap[creator] = { count: 0, scoreSum: 0, scored: 0 }
        creatorsMap[creator]!.count++
      }
    })

    const meanScore = scoredCount > 0 ? totalScoreSum / scoredCount : 0
    let varianceSum = 0
    entries.forEach((item) => {
      const rawScore = item.media?.averageScore
      if (typeof rawScore === "number" && rawScore > 0) {
        const s = rawScore > 10 ? rawScore / 10 : rawScore
        varianceSum += Math.pow(s - meanScore, 2)
      }
    })
    const standardDeviation = scoredCount > 1 ? Math.sqrt(varianceSum / scoredCount) : 0

    const hoursConsumed = Math.round(totalMinutes / 60)
    const daysConsumed = (hoursConsumed / 24).toFixed(1)

    const mediaBreakdown = Object.entries(mediaCounts).map(([type, count]) => ({
      mediaType: type.toLowerCase(),
      count,
      percentage: Math.round((count / totalTitles) * 100),
      meanScore,
      hours: Math.round((count * 120) / 60),
    }))

    const scores = Object.entries(scoreMap).map(([scoreStr, count]) => ({
      score: Number(scoreStr),
      count,
    }))

    const releaseYearGraph = Object.entries(releaseYears)
      .map(([year, count]) => ({
        year: Number(year),
        count,
        titles: count,
        meanScore: 0,
        hours: 0,
      }))
      .sort((a, b) => a.year - b.year)

    const topGenres = Object.entries(genresMap)
      .map(([name, data]) => ({
        genre: name,
        count: data.count,
        meanScore: data.scored > 0 ? Number((data.scoreSum / data.scored).toFixed(1)) : 0,
        hours: 0,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)

    const topCreators = Object.entries(creatorsMap)
      .map(([name, data]) => ({ name, count: data.count, meanScore: 0 }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)

    const formatDistribution = Object.entries(formatMap).map(([format, count]) => ({
      name: format,
      count,
      percentage: Math.round((count / totalTitles) * 100),
    }))

    const statusDistribution = Object.entries(statusMap).map(([status, count]) => ({
      name: status,
      count,
      percentage: Math.round((count / totalTitles) * 100),
    }))

    return {
      overview: {
        totalTitles,
        daysConsumed: Number(daysConsumed),
        daysPlanned: 0,
        meanScore,
        standardDeviation,
        scoredCount,
      },
      mediaBreakdown,
      scoreDistribution: {
        scores,
        unratedCount,
      },
      releaseYearGraph,
      topGenres,
      topCreators,
      formatDistribution,
      statusDistribution,
    }
  }, [entries])

  // Overview lists filtered by overviewSearchQuery
  const filteredListsOverview = useMemo(() => {
    if (!overviewSearchQuery.trim()) return lists
    return lists.filter((l) => matchesAnyFuzzy(overviewSearchQuery, [l.name, l.description]))
  }, [lists, overviewSearchQuery])

  return (
    <div className="flex w-full flex-1 flex-col bg-(--background) text-(--foreground)">
      {/* 1. Top User Banner */}
      <ProfileBanner
        bannerUrl={initialProfile?.bannerUrl}
        bannerOverlayUrl={initialProfile?.bannerOverlayUrl}
        avatarUrl={initialProfile?.avatarUrl}
        avatarFrame={initialProfile?.avatarFrame}
        displayName={initialProfile?.displayName}
        username={username}
        nameStyle={getDisplayNameStyleCss(initialProfile?.displayNameStyle)}
        nameClassName={getDisplayNameEffectClasses(initialProfile?.displayNameStyle?.effect)}
        pronouns={initialProfile?.pronouns}
        statusText={initialProfile?.statusText}
      />

      {/* 2. Main Container */}
      <main className="space-y-6 px-4 py-6 sm:px-6 lg:px-8 mx-auto w-full max-w-[84rem]">
        {/* ================================================================== */}
        {/* VIEW A: PLAYLISTS OVERVIEW (Like YouTube / Spotify Playlists)     */}
        {/* ================================================================== */}
        {!selectedList ? (
          <div className="space-y-6">
            {/* Header & Controls */}
            <div className="gap-4 sm:flex-row sm:items-center sm:justify-between flex flex-col">
              <div>
                <h1 className="text-2xl font-bold tracking-tight font-heading text-(--foreground)">{tUi("title")}</h1>
                <p className="mt-1 text-xs text-(--color-grey-vibrant)">{tUi("subtitle")}</p>
              </div>

              <div className="gap-2 flex items-center">
                <div className="sm:w-64 relative w-full">
                  <IconSearch className="start-3 size-4 pointer-events-none absolute top-1/2 -translate-y-1/2 text-(--color-grey-vibrant)" />
                  <Input type="text" placeholder={tUi("searchPlaceholder")} value={overviewSearchQuery} onChange={(e) => setOverviewSearchQuery(e.target.value)} className="h-9 rounded-2xl ps-9 text-xs" />
                </div>

                {isPageOwner && (
                  <Button onClick={() => setCreateDialogOpen(true)} size="s" className="h-9 gap-1.5 rounded-2xl px-3.5 text-xs font-semibold text-white bg-(--color-primary-vibrant) hover:bg-(--color-primary-vibrant)/90">
                    <IconPlus className="size-4" />
                    <span>{tUi("newList")}</span>
                  </Button>
                )}
              </div>
            </div>

            {/* Overview Lists Grid */}
            {loading ? (
              <div className="h-64 gap-2 flex flex-col items-center justify-center text-(--color-grey-vibrant)">
                <IconLoader2 className="size-6 animate-spin text-(--color-primary-vibrant)" />
                <span className="text-sm">{tUi("loading")}</span>
              </div>
            ) : filteredListsOverview.length === 0 ? (
              <div className="rounded-2xl p-12 shadow-xl backdrop-blur-xl flex flex-col items-center justify-center border border-(--border) bg-frost/50 text-center">
                <div className="size-14 rounded-2xl flex items-center justify-center border border-(--border) bg-(--accent)/50 text-(--color-grey-vibrant)">
                  <IconListDetails className="size-7 opacity-40" />
                </div>
                <h3 className="mt-4 text-base font-semibold font-heading text-(--foreground)">{tUi("empty")}</h3>
                <p className="mt-1 max-w-sm text-xs text-(--color-grey-vibrant)">
                  {overviewSearchQuery
                    ? `No custom lists match "${overviewSearchQuery}".`
                    : isPageOwner
                      ? "Create your first custom collection to organize media across anime, movies, manga, and TV."
                      : `${username} hasn't created any public custom lists yet.`}
                </p>
                {isPageOwner && !overviewSearchQuery && (
                  <Button onClick={() => setCreateDialogOpen(true)} size="s" className="mt-4 gap-1.5 rounded-2xl text-white bg-(--color-primary-vibrant) hover:bg-(--color-primary-vibrant)/90">
                    <IconPlus className="size-4" />
                    <span>{tUi("createCustomList")}</span>
                  </Button>
                )}
              </div>
            ) : (
              <div className="gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 grid grid-cols-1">
                {filteredListsOverview.map((list) => {
                  const isShared = !list.isOwner && list.role && list.role !== "OWNER"

                  return (
                    <div
                      key={list.id}
                      onClick={() => handleSelectList(list)}
                      className="group rounded-2xl p-5 backdrop-blur-xl flex cursor-pointer flex-col justify-between border border-(--border) bg-frost transition-all hover:border-(--border) hover:shadow-lg"
                    >
                      <div>
                        {/* Cover / Icon Area */}
                        <div className="mb-3 aspect-video rounded-xl relative w-full overflow-hidden border border-(--border)/40 bg-(--accent)/40">
                          <CustomListCoverBanner covers={list.covers} fallbackImage={list.coverImage} count={list.entriesCount} name={list.name} />

                          {/* Privacy & Shared Badges on Cover */}
                          <div className="end-2 top-2 gap-1 absolute z-10 flex items-center">
                            {list.isPrivate && (
                              <Badge variant="secondary" className="gap-1 backdrop-blur-md text-[10px]">
                                <IconLock className="size-2.5" />
                                <span>{tUi("private")}</span>
                              </Badge>
                            )}
                            {isShared && (
                              <Badge variant="outline" className="gap-1 backdrop-blur-md text-[10px]">
                                <IconUsers className="size-2.5" />
                                <span>{list.role}</span>
                              </Badge>
                            )}
                          </div>
                        </div>

                        {/* Title & Description */}
                        <h3 className="text-sm font-bold line-clamp-1 font-heading text-(--foreground) transition-colors group-hover:text-(--color-primary-vibrant)">{list.name}</h3>

                        {list.description ? <p className="mt-1 text-xs line-clamp-2 text-(--color-grey-vibrant)">{list.description}</p> : <p className="mt-1 text-xs text-(--color-grey-vibrant)/50 italic">{tUi("noDescription")}</p>}
                      </div>

                      {/* Footer Info */}
                      <div className="mt-4 pt-3 text-xs flex items-center justify-between border-t border-(--border)/30 text-(--color-grey-vibrant)">
                        <span className="font-mono text-[11px]">
                          {list.entriesCount} {list.entriesCount === 1 ? "item" : "items"}
                        </span>
                        <div className="gap-1 group-hover:translate-x-0.5 flex items-center text-(--color-primary-vibrant) transition-transform">
                          <span className="font-semibold text-[11px]">{tUi("view")}</span>
                          <IconChevronRight className="size-3.5" />
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        ) : (
          /* ================================================================== */
          /* VIEW B: SELECTED CUSTOM LIST DETAIL VIEW                           */
          /* ================================================================== */
          <div className="space-y-6">
            {/* Back to All Lists Button */}
            <div className="flex items-center">
              <Button variant="outline" size="s" onClick={handleBackToOverview} className="gap-1.5 text-xs font-semibold rounded-full border-(--border) bg-frost text-(--foreground) hover:bg-(--accent)/50">
                <IconArrowLeft className="size-3.5" />
                <span>{tUi("allCustomLists")}</span>
              </Button>
            </div>

            {/* FROSTED TOOLBAR CARD */}
            <div className="rounded-2xl shadow-xl backdrop-blur-2xl border border-(--border) bg-frost text-(--foreground)">
              {/* Top Row: Pills & Actions */}
              <div className="gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between flex flex-col">
                {/* Left: Custom Lists Selector Pills */}
                <div className="no-scrollbar gap-2 pe-2 flex items-center overflow-x-auto">
                  {lists.map((list) => {
                    const isSelected = selectedList.id === list.id
                    const isShared = !list.isOwner && list.role && list.role !== "OWNER"

                    return (
                      <button
                        key={list.id}
                        type="button"
                        onClick={() => handleSelectList(list)}
                        className={cn(
                          "h-8 gap-2 px-3 text-xs font-semibold tracking-wider flex shrink-0 items-center rounded-full border transition-all",
                          isSelected ? "border-(--border) bg-(--accent)/80 text-(--foreground) shadow-sm" : "border-(--border) bg-(--surface)/60 text-(--color-grey-vibrant) hover:bg-(--accent)/40 hover:text-(--foreground)"
                        )}
                      >
                        <IconListDetails className="size-3.5 text-(--color-primary-vibrant)" />
                        <span className="sm:max-w-[180px] max-w-[130px] truncate">{list.name}</span>

                        {list.isPrivate && <IconLock className="size-3 text-(--color-grey-vibrant)" />}

                        {isShared && (
                          <span className="py-0.2 gap-0.5 px-1.5 font-semibold flex items-center rounded-full bg-(--color-primary-vibrant)/10 text-[9px] text-(--color-primary-vibrant)">
                            <IconUsers className="size-2.5" />
                            <span>{list.role}</span>
                          </span>
                        )}
                      </button>
                    )
                  })}

                  {/* + New List Trigger */}
                  {isPageOwner && (
                    <Button
                      variant="outline"
                      size="s"
                      onClick={() => setCreateDialogOpen(true)}
                      className="h-8 gap-1 px-3 text-xs font-medium shrink-0 rounded-full border-dashed border-(--border) bg-(--surface)/40 text-(--color-grey-vibrant) hover:border-(--border) hover:bg-(--accent)/60 hover:text-(--foreground)"
                    >
                      <IconPlus className="size-3.5 text-(--color-primary-vibrant)" />
                      <span>{tUi("newList")}</span>
                    </Button>
                  )}
                </div>

                {/* Right: Tab Switcher & Edit / Collab Controls */}
                <div className="gap-2 flex shrink-0 flex-wrap items-center">
                  {/* View Switcher Tabs */}
                  <div className="h-8 gap-0.5 p-0.5 backdrop-blur-md flex items-center rounded-full border border-(--border) bg-frost/80">
                    <button
                      type="button"
                      onClick={() => setActiveTab("list")}
                      className={cn(
                        "gap-1.5 px-3 py-1 text-xs font-semibold tracking-wider flex items-center rounded-full uppercase transition-all",
                        activeTab === "list" ? "shadow-xs bg-(--accent) text-(--foreground)" : "text-(--color-grey-vibrant) hover:text-(--foreground)"
                      )}
                    >
                      <IconListDetails className="size-3.5" />
                      <span>{tUi("tabList")}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab("comments")}
                      className={cn(
                        "gap-1.5 px-3 py-1 text-xs font-semibold tracking-wider flex items-center rounded-full uppercase transition-all",
                        activeTab === "comments" ? "shadow-xs bg-(--accent) text-(--foreground)" : "text-(--color-grey-vibrant) hover:text-(--foreground)"
                      )}
                    >
                      <IconMessageCircle className="size-3.5" />
                      <span>{tUi("tabComments")}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab("stats")}
                      className={cn(
                        "gap-1.5 px-3 py-1 text-xs font-semibold tracking-wider flex items-center rounded-full uppercase transition-all",
                        activeTab === "stats" ? "shadow-xs bg-(--accent) text-(--foreground)" : "text-(--color-grey-vibrant) hover:text-(--foreground)"
                      )}
                    >
                      <IconChartBar className="size-3.5" />
                      <span>{tUi("tabStats")}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab("activity")}
                      className={cn(
                        "gap-1.5 px-3 py-1 text-xs font-semibold tracking-wider flex items-center rounded-full uppercase transition-all",
                        activeTab === "activity" ? "shadow-xs bg-(--accent) text-(--foreground)" : "text-(--color-grey-vibrant) hover:text-(--foreground)"
                      )}
                    >
                      <IconClockHour4 className="size-3.5" />
                      <span>{tUi("tabActivity")}</span>
                    </button>
                  </div>

                  {/* Edit Toggle (Owner & Editors) */}
                  {canEditList && activeTab === "list" && (
                    <Button
                      variant={isEditMode ? "secondary" : "outline"}
                      size="s"
                      onClick={() => {
                        if (isEditMode && hasUnsavedChanges) {
                          if (!confirm("Exit edit mode without saving changes?")) return
                        }
                        setIsEditMode(!isEditMode)
                      }}
                      className={cn(
                        "h-8 gap-1.5 text-xs font-semibold rounded-full border",
                        isEditMode ? "border-primary bg-(--color-primary-vibrant)/20 text-(--color-primary-vibrant)" : "border-(--border) bg-(--surface)/60 text-(--foreground) hover:bg-(--accent)/60"
                      )}
                    >
                      <IconEdit className="size-3.5" />
                      <span>{isEditMode ? "Done" : "Edit"}</span>
                    </Button>
                  )}

                  {/* Collaborators Dialog Trigger (Owner Only) */}
                  {isListOwner && (
                    <Button variant="outline" size="s" onClick={handleOpenCollaborators} className="h-8 gap-1.5 text-xs font-medium rounded-full border border-(--border) bg-(--surface)/60 text-(--foreground) hover:bg-(--accent)/60">
                      <IconUsers className="size-3.5 text-(--color-primary-vibrant)" />
                      <span className="sm:inline hidden">{tUi("collaborators")}</span>
                    </Button>
                  )}

                  {/* Delete List Trigger (Owner Only) */}
                  {isListOwner && (
                    <Button
                      variant="ghost"
                      size="s"
                      iconOnly
                      onClick={handleDeleteList}
                      aria-label={tUi("deleteCustomList")}
                      className="size-8 rounded-full text-(--color-grey-vibrant) hover:bg-negative-vibrant/10 hover:text-negative-vibrant"
                    >
                      <IconTrash className="size-4" />
                    </Button>
                  )}
                </div>
              </div>

              {/* Bottom Row: In-list Search & Multi-Select Media Filter */}
              {activeTab === "list" && (
                <>
                  <Separator className="bg-frost/40" />
                  <div className="gap-3 p-3 lg:flex-row lg:items-center lg:justify-between flex flex-col">
                    {/* Search inside the active list */}
                    <div className="max-w-md relative flex-1">
                      <IconSearch className="start-3 size-4 pointer-events-none absolute top-1/2 -translate-y-1/2 text-(--color-grey-vibrant)" />
                      <Input
                        type="text"
                        placeholder={`Search in "${selectedList.name}"...`}
                        value={entrySearchQuery}
                        onChange={(e) => setEntrySearchQuery(e.target.value)}
                        className="h-9 rounded-2xl ps-9 pe-8 text-xs backdrop-blur-md w-full border border-(--border) bg-(--surface)/60 text-(--foreground) placeholder:text-(--color-grey-vibrant)"
                      />
                      {entrySearchQuery && (
                        <button type="button" onClick={() => setEntrySearchQuery("")} className="end-2 absolute top-1/2 -translate-y-1/2 text-(--color-grey-vibrant) hover:text-(--foreground)">
                          <IconX className="size-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Right: Multi-Select Media Filter & Sort */}
                    <div className="no-scrollbar gap-2 pt-1 lg:pt-0 flex flex-wrap items-center overflow-x-auto">
                      {mediaTypeOptions.length > 0 && <MultiSelectFilterPopover label="Media Types" allLabel="All Media Types" options={mediaTypeOptions} selected={selectedMediaTypes} onChange={setSelectedMediaTypes} />}

                      <select value={sortBy} onChange={(e) => setSortBy(e.target.value as any)} className="h-8 rounded-2xl px-2.5 text-xs backdrop-blur-md border border-(--border) bg-(--surface)/80 text-(--foreground) focus:outline-none">
                        <option value="order">{tUi("customOrder")}</option>
                        <option value="title">Title (A-Z)</option>
                        <option value="addedAt">{tUi("dateAdded")}</option>
                      </select>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* ================================================================ */}
            {/* TAB 1: LIST CONTENT                                              */}
            {/* ================================================================ */}
            {activeTab === "list" && (
              <div>
                {/* Edit Mode Panel: Edit Title, Description, Privacy & Reordering */}
                {isEditMode && (
                  <div className="mb-6 space-y-4 rounded-2xl border-primary/40 p-4 shadow-xl backdrop-blur-xl border bg-(--surface)/90">
                    <div className="gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between flex flex-col border-b border-(--border)/40">
                      <div className="gap-2 flex items-center">
                        <IconEdit className="size-5 text-(--color-primary-vibrant)" />
                        <div>
                          <h4 className="text-xs font-bold text-(--foreground)">{tUi("editTitle")}</h4>
                          <p className="text-[11px] text-(--color-grey-vibrant)">{tUi("editDesc")}</p>
                        </div>
                      </div>

                      <div className="gap-2 flex items-center">
                        <Button size="s" onClick={handleSaveEditChanges} disabled={isSaving} className="h-8 gap-1.5 font-semibold text-white rounded-full bg-(--color-primary-vibrant) hover:bg-(--color-primary-vibrant)/90">
                          {isSaving ? <IconLoader2 className="size-3.5 animate-spin" /> : <IconCheck className="size-3.5" />}
                          <span>{tUi("saveChanges")}</span>
                        </Button>
                        <Button
                          variant="outline"
                          size="s"
                          onClick={() => {
                            if (hasUnsavedChanges && !confirm("Discard unsaved changes?")) return
                            setIsEditMode(false)
                          }}
                          className="h-8 text-xs rounded-full border-(--border)"
                        >
                          Done
                        </Button>
                      </div>
                    </div>

                    {/* Metadata Edit Fields */}
                    <div className="gap-3 sm:grid-cols-2 grid grid-cols-1">
                      <div className="space-y-1">
                        <label className="font-semibold text-[11px] text-(--color-grey-vibrant)">{tUi("listName")}</label>
                        <Input
                          type="text"
                          value={editName}
                          onChange={(e) => {
                            setEditName(e.target.value)
                            setHasUnsavedChanges(true)
                          }}
                          className="h-8.5 rounded-xl text-xs"
                        />
                      </div>

                      <div className="rounded-xl px-3 py-2 flex items-center justify-between border border-(--border)/50 bg-(--accent)/20">
                        <div className="space-y-0.5">
                          <span className="text-xs font-semibold text-(--foreground)">{tUi("privatePlaylist")}</span>
                          <p className="text-[10px] text-(--color-grey-vibrant)">{tUi("privatePlaylistDesc")}</p>
                        </div>
                        <input
                          type="checkbox"
                          checked={editIsPrivate}
                          onChange={(e) => {
                            setEditIsPrivate(e.target.checked)
                            setHasUnsavedChanges(true)
                          }}
                          className="size-4 rounded accent-primary cursor-pointer"
                        />
                      </div>

                      <div className="space-y-1 sm:col-span-2">
                        <label className="font-semibold text-[11px] text-(--color-grey-vibrant)">{tUi("description")}</label>
                        <textarea
                          rows={2}
                          value={editDescription}
                          onChange={(e) => {
                            setEditDescription(e.target.value)
                            setHasUnsavedChanges(true)
                          }}
                          className="rounded-xl border-input p-2.5 text-xs w-full border bg-transparent focus:outline-none"
                          placeholder={tUi("collectionDescPlaceholder")}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {entriesLoading ? (
                  <div className="h-64 gap-2 flex flex-col items-center justify-center text-(--color-grey-vibrant)">
                    <IconLoader2 className="size-6 animate-spin text-(--color-primary-vibrant)" />
                    <span className="text-sm">{tUi("loadingEntries")}</span>
                  </div>
                ) : filteredEntries.length === 0 ? (
                  <div className="rounded-2xl p-12 shadow-xl backdrop-blur-xl flex flex-col items-center justify-center border border-(--border) bg-frost/50 text-center">
                    <div className="size-14 rounded-2xl flex items-center justify-center border border-(--border) bg-(--accent)/50 text-(--color-grey-vibrant)">
                      <IconListDetails className="size-7 opacity-40" />
                    </div>
                    <h3 className="mt-4 text-base font-semibold font-heading text-(--foreground)">{entrySearchQuery ? `No entries matching "${entrySearchQuery}"` : "This custom list is empty"}</h3>
                    <p className="mt-1 max-w-sm text-xs text-(--color-grey-vibrant)">{entrySearchQuery ? "Try clearing your search query or filters." : "Open any media card hovercard and use the Custom Lists tab to add items."}</p>
                  </div>
                ) : isEditMode ? (
                  /* Edit Mode Interactive Reordering List */
                  <div className="space-y-2.5">
                    {filteredEntries.map((item, idx) => {
                      const media = item.media
                      const title = media?.titlePrimary || media?.titleEnglish || media?.titleRomaji || "Untitled"
                      const cover = media?.coverImage || media?.images?.coverMedium || null

                      return (
                        <div
                          key={item.entry.id}
                          draggable
                          onDragStart={() => handleDragStart(idx)}
                          onDragOver={(e) => handleDragOver(e, idx)}
                          onDragEnd={handleDragEnd}
                          className={cn(
                            "gap-3 rounded-2xl p-3 backdrop-blur-md flex items-center justify-between border border-(--border) bg-(--surface)/60 transition-all",
                            draggedIdx === idx ? "border-primary opacity-40" : "hover:border-(--border)"
                          )}
                        >
                          <div className="min-w-0 gap-3 flex flex-1 items-center">
                            <div className="cursor-grab text-(--color-grey-vibrant) hover:text-(--foreground) active:cursor-grabbing">
                              <IconGripVertical className="size-5" />
                            </div>

                            <span className="size-6 text-xs font-bold flex shrink-0 items-center justify-center rounded-full bg-(--accent) font-mono text-(--foreground)">#{idx + 1}</span>

                            <div className="size-12 rounded-xl relative shrink-0 overflow-hidden border border-(--border) bg-(--accent)">
                              {cover ? (
                                <Image src={cover} alt={title} fill className="object-cover" sizes="48px" />
                              ) : (
                                <div className="flex size-full items-center justify-center text-(--color-grey-vibrant)">
                                  <IconListDetails className="size-5" />
                                </div>
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="gap-2 flex items-center">
                                <span className="text-xs font-bold truncate text-(--foreground)">{title}</span>
                                <Badge variant="outline" className="py-0 font-mono text-[10px] uppercase">
                                  {item.entry.mediaType}
                                </Badge>
                              </div>
                              {item.entry.customNotes && <p className="mt-0.5 truncate text-[11px] text-(--color-grey-vibrant) italic">"{item.entry.customNotes}"</p>}
                            </div>
                          </div>

                          <div className="gap-1.5 flex shrink-0 items-center">
                            <Button variant="ghost" size="xs" iconOnly onClick={() => handleMoveEntry(idx, "up")} disabled={idx === 0} className="size-7 rounded-lg text-(--color-grey-vibrant) hover:text-(--foreground)">
                              <IconChevronUp className="size-4" />
                            </Button>

                            <Button
                              variant="ghost"
                              size="xs"
                              iconOnly
                              onClick={() => handleMoveEntry(idx, "down")}
                              disabled={idx === filteredEntries.length - 1}
                              className="size-7 rounded-lg text-(--color-grey-vibrant) hover:text-(--foreground)"
                            >
                              <IconChevronDown className="size-4" />
                            </Button>

                            <Button variant="ghost" size="xs" iconOnly onClick={() => handleRemoveEntry(item)} className="ms-1 size-7 rounded-lg text-negative-vibrant hover:bg-negative-vibrant/10">
                              <IconTrash className="size-4" />
                            </Button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  /* Normal Mode: BorealisCardGroup Grid matching Reference Images */
                  <BorealisCardGroup grid variant="none" gap="md" className="w-full">
                    {filteredEntries.map((item, idx) => (
                      <BorealisCard
                        key={item.entry.id}
                        type={item.entry.mediaType.toLowerCase() as any}
                        data={item}
                        showSubtitle={false}
                        showHoverSubtitle={false}
                        showTabNav={true}
                        showExtras={true}
                        showBadges={true}
                        statusIconOnly={true}
                        size="md"
                        canEdit={canEditList}
                        priority={idx < 8}
                        className="w-full"
                      />
                    ))}
                  </BorealisCardGroup>
                )}
              </div>
            )}

            {/* ================================================================ */}
            {/* TAB 2: COMMENTS ON CUSTOM LIST                                   */}
            {/* ================================================================ */}
            {activeTab === "comments" && (
              <div className="max-w-3xl space-y-6">
                <form onSubmit={handlePostComment} className="rounded-2xl p-4 backdrop-blur-2xl border border-(--border) bg-frost">
                  <label className="text-xs font-semibold text-(--foreground)">Leave a comment on "{selectedList.name}"</label>
                  <textarea
                    rows={3}
                    placeholder={tUi("commentPlaceholder")}
                    value={newCommentText}
                    onChange={(e) => setNewCommentText(e.target.value)}
                    required
                    className="mt-2 rounded-xl p-3 text-xs w-full border border-(--border) bg-(--surface)/60 text-(--foreground) placeholder:text-(--color-grey-vibrant) focus:outline-none"
                  />

                  <div className="mt-3 flex items-center justify-between">
                    <label className="gap-2 text-xs flex cursor-pointer items-center text-(--color-grey-vibrant)">
                      <input type="checkbox" checked={newCommentSpoiler} onChange={(e) => setNewCommentSpoiler(e.target.checked)} className="rounded accent-primary" />
                      <span>{tUi("markAsSpoiler")}</span>
                    </label>

                    <Button type="submit" size="s" disabled={!newCommentText.trim() || submittingComment} className="font-semibold text-white rounded-full bg-(--color-primary-vibrant) hover:bg-(--color-primary-vibrant)/90">
                      {submittingComment ? <IconLoader2 className="size-3.5 animate-spin" /> : "Post Comment"}
                    </Button>
                  </div>
                </form>

                {commentsLoading ? (
                  <div className="h-32 flex items-center justify-center text-(--color-grey-vibrant)">
                    <IconLoader2 className="size-6 animate-spin text-(--color-primary-vibrant)" />
                  </div>
                ) : comments.length === 0 ? (
                  <div className="rounded-2xl p-8 border border-(--border) bg-frost/40 text-center text-(--color-grey-vibrant)">
                    <IconMessageCircle className="size-8 mx-auto opacity-40" />
                    <p className="mt-2 text-xs">{tUi("noComments")}</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {comments.map((comment) => {
                      const canDelete = comment.authorId === session?.user?.id || isListOwner

                      return (
                        <div key={comment.id} className="rounded-2xl p-4 backdrop-blur-xl border border-(--border) bg-frost/60">
                          <div className="gap-3 flex items-start justify-between">
                            <div className="gap-2.5 flex items-center">
                              <div className="size-8 relative overflow-hidden rounded-full border border-(--border) bg-(--accent)">
                                {comment.author?.avatarUrl ? (
                                  <Image src={comment.author.avatarUrl} alt={comment.author.username} fill className="object-cover" sizes="32px" />
                                ) : (
                                  <div className="text-xs font-bold flex size-full items-center justify-center text-(--color-grey-vibrant)">{comment.author?.username?.charAt(0).toUpperCase()}</div>
                                )}
                              </div>

                              <div>
                                <span className="text-xs font-bold text-(--foreground)">{comment.author?.displayName || comment.author?.username}</span>
                                <span className="ms-1.5 text-[10px] text-(--color-grey-vibrant)">@{comment.author?.username}</span>
                              </div>
                            </div>

                            {canDelete && (
                              <Button variant="ghost" size="xs" iconOnly onClick={() => handleDeleteComment(comment.id)} className="size-7 rounded-lg text-(--color-grey-vibrant) hover:text-negative-vibrant">
                                <IconTrash className="size-3.5" />
                              </Button>
                            )}
                          </div>

                          <p className={cn("mt-2 text-xs leading-relaxed text-(--foreground)", comment.isSpoiler && "blur-xs cursor-pointer transition-all hover:blur-none")}>{comment.content}</p>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ================================================================ */}
            {/* TAB 3: STATS (EXACT COMBINED DESIGN FROM OTHER LISTS)            */}
            {/* ================================================================ */}
            {activeTab === "stats" && (
              <div className="space-y-6">
                {!customListStats ? (
                  <div className="rounded-2xl p-12 border border-(--border) bg-frost/40 text-center text-(--color-grey-vibrant)">
                    <IconChartBar className="size-10 mx-auto opacity-30" />
                    <p className="mt-3 text-sm font-semibold">{tUi("noStats")}</p>
                    <p className="mt-1 text-xs">{tUi("noStatsDesc")}</p>
                  </div>
                ) : (
                  <>
                    {/* 1. Overview KPI Cards */}
                    <div className="gap-3 sm:grid-cols-3 lg:grid-cols-6 grid grid-cols-2">
                      <Card className="rounded-2xl p-4 backdrop-blur-md flex flex-col justify-between border border-(--border)/60 bg-(--surface)/60">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold tracking-wider text-[11px] text-(--color-grey-vibrant) uppercase">{tUi("totalTitles")}</span>
                          <IconStack2 className="size-4 shrink-0 text-(--color-primary-vibrant)" />
                        </div>
                        <div className="mt-3">
                          <span className="text-2xl font-bold tracking-tight sm:text-3xl font-heading text-(--foreground)">{customListStats.overview.totalTitles}</span>
                          <p className="mt-0.5 text-xs truncate text-(--color-grey-vibrant)">{tUi("inThisPlaylist")}</p>
                        </div>
                      </Card>

                      <Card className="rounded-2xl p-4 backdrop-blur-md flex flex-col justify-between border border-(--border)/60 bg-(--surface)/60">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold tracking-wider text-[11px] text-(--color-grey-vibrant) uppercase">{tUi("timeSpent")}</span>
                          <IconClock className="size-4 shrink-0 text-(--color-primary-vibrant)" />
                        </div>
                        <div className="mt-3">
                          <span className="text-2xl font-bold tracking-tight sm:text-3xl font-heading text-(--foreground)">{customListStats.overview.daysConsumed}d</span>
                          <p className="mt-0.5 text-xs truncate text-(--color-grey-vibrant)">{Math.round(customListStats.overview.daysConsumed * 24)}h estimated</p>
                        </div>
                      </Card>

                      <Card className="rounded-2xl p-4 backdrop-blur-md flex flex-col justify-between border border-(--border)/60 bg-(--surface)/60">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold tracking-wider text-[11px] text-(--color-grey-vibrant) uppercase">{tUi("meanScore")}</span>
                          <IconStar className="size-4 shrink-0 text-(--color-primary-vibrant)" />
                        </div>
                        <div className="mt-3">
                          <span className="text-2xl font-bold tracking-tight sm:text-3xl font-heading text-(--foreground)">{customListStats.overview.meanScore > 0 ? `${customListStats.overview.meanScore.toFixed(1)}/10` : "—"}</span>
                          <p className="mt-0.5 text-xs truncate text-(--color-grey-vibrant)">{customListStats.overview.scoredCount} scored</p>
                        </div>
                      </Card>

                      <Card className="rounded-2xl p-4 backdrop-blur-md flex flex-col justify-between border border-(--border)/60 bg-(--surface)/60">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold tracking-wider text-[11px] text-(--color-grey-vibrant) uppercase">{tUi("stdDeviation")}</span>
                          <IconChartDots className="size-4 shrink-0 text-(--color-primary-vibrant)" />
                        </div>
                        <div className="mt-3">
                          <span className="text-2xl font-bold tracking-tight sm:text-3xl font-heading text-(--foreground)">
                            {customListStats.overview.standardDeviation > 0 ? `±${customListStats.overview.standardDeviation.toFixed(2)}` : "—"}
                          </span>
                          <p className="mt-0.5 text-xs truncate text-(--color-grey-vibrant)">{tUi("scoreVariance")}</p>
                        </div>
                      </Card>

                      <Card className="rounded-2xl p-4 backdrop-blur-md flex flex-col justify-between border border-(--border)/60 bg-(--surface)/60">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold tracking-wider text-[11px] text-(--color-grey-vibrant) uppercase">{tUi("ratedCoverage")}</span>
                          <IconCheck className="size-4 shrink-0 text-(--color-primary-vibrant)" />
                        </div>
                        <div className="mt-3">
                          <span className="text-2xl font-bold tracking-tight sm:text-3xl font-heading text-(--foreground)">{Math.round((customListStats.overview.scoredCount / customListStats.overview.totalTitles) * 100)}%</span>
                          <p className="mt-0.5 text-xs truncate text-(--color-grey-vibrant)">
                            {customListStats.overview.scoredCount} of {customListStats.overview.totalTitles} rated
                          </p>
                        </div>
                      </Card>

                      <Card className="rounded-2xl p-4 backdrop-blur-md flex flex-col justify-between border border-(--border)/60 bg-(--surface)/60">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold tracking-wider text-[11px] text-(--color-grey-vibrant) uppercase">{tUi("mediaTypes")}</span>
                          <IconCalendarEvent className="size-4 shrink-0 text-(--color-primary-vibrant)" />
                        </div>
                        <div className="mt-3">
                          <span className="text-2xl font-bold tracking-tight sm:text-3xl font-heading text-(--foreground)">{customListStats.mediaBreakdown.length}</span>
                          <p className="mt-0.5 text-xs truncate text-(--color-grey-vibrant)">{tUi("mixedFormats")}</p>
                        </div>
                      </Card>
                    </div>

                    {/* 2. Media Types Breakdown Grid */}
                    {customListStats.mediaBreakdown.length > 0 && (
                      <Card className="rounded-2xl p-5 backdrop-blur-md border border-(--border)/60 bg-(--surface)/60">
                        <h4 className="mb-4 text-xs font-bold tracking-wider text-(--color-grey-vibrant) uppercase">{tUi("mediaBreakdown")}</h4>
                        <div className="gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 grid grid-cols-1">
                          {customListStats.mediaBreakdown.map((mb) => {
                            const IconComp = MEDIA_ICONS[mb.mediaType.toUpperCase()] || IconListDetails
                            return (
                              <div key={mb.mediaType} className="rounded-xl p-3.5 flex flex-col justify-between border border-(--border)/40 bg-(--accent)/20">
                                <div>
                                  <div className="flex items-center justify-between">
                                    <div className="gap-2 flex items-center">
                                      <IconComp className="size-4 text-(--color-primary-vibrant)" />
                                      <span className="text-xs font-bold text-(--foreground) uppercase">{mb.mediaType}</span>
                                    </div>
                                    <span className="text-xs font-bold font-mono text-(--foreground)">{mb.count}</span>
                                  </div>
                                  <Progress value={mb.percentage} className="my-2.5 h-1.5" />
                                </div>
                                <span className="text-[10px] text-(--color-grey-vibrant)">{mb.percentage}% of playlist</span>
                              </div>
                            )
                          })}
                        </div>
                      </Card>
                    )}

                    {/* 3. Charts: Score Distribution & Year Timeline */}
                    <div className="gap-4 lg:grid-cols-2 grid grid-cols-1">
                      <ScoreDistributionChart scores={customListStats.scoreDistribution.scores} unratedCount={customListStats.scoreDistribution.unratedCount} meanScore={customListStats.overview.meanScore} />
                      <YearTimelineChart releaseYears={customListStats.releaseYearGraph} activityYears={[]} mediaType="anime" />
                    </div>

                    {/* 4. Top Genres & Studios/Creators */}
                    <GenreStudioBreakdown genres={customListStats.topGenres} creators={customListStats.topCreators} mediaType="anime" />

                    {/* 5. Format & Status Distribution */}
                    <FormatCountryDistribution formats={customListStats.formatDistribution} countries={[]} statuses={customListStats.statusDistribution} />
                  </>
                )}
              </div>
            )}

            {/* ================================================================ */}
            {/* TAB 4: ACTIVITY (CHRONOLOGICAL STREAM)                           */}
            {/* ================================================================ */}
            {activeTab === "activity" && selectedList && (
              <ActivityFeed fetchPage={fetchPlaylistActivity} resetKey={selectedList.id} limit={20} emptyTitle="No recorded activity yet" emptyDescription="Changes, additions, and updates to this custom list will appear here." />
            )}
          </div>
        )}
      </main>

      {/* ==================================================================== */}
      {/* MODAL 1: CREATE CUSTOM LIST DIALOG                                   */}
      {/* ==================================================================== */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent size="m" className="p-5 sm:p-6">
          <form onSubmit={handleCreateList} className="space-y-4">
            <DialogHeader>
              <DialogTitle>{tUi("createCustomList")}</DialogTitle>
            </DialogHeader>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-(--foreground)">{tUi("listName")}</label>
              <Input type="text" placeholder={tUi("listNamePlaceholder")} value={newListName} onChange={(e) => setNewListName(e.target.value)} maxLength={100} required className="rounded-xl" />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-(--foreground)">Description (Optional)</label>
              <textarea
                rows={3}
                placeholder={tUi("briefNotePlaceholder")}
                value={newListDescription}
                onChange={(e) => setNewListDescription(e.target.value)}
                className="rounded-xl border-input px-3 py-2 text-xs shadow-xs w-full border bg-transparent placeholder:text-(--color-grey-vibrant) focus:outline-none"
              />
            </div>

            <div className="rounded-xl p-3 flex items-center justify-between border border-(--border)/50 bg-(--accent)/20">
              <div className="space-y-0.5">
                <div className="gap-1.5 text-xs font-semibold flex items-center text-(--foreground)">
                  <IconLock className="size-3.5 text-(--color-grey-vibrant)" />
                  <span>{tUi("privateList")}</span>
                </div>
                <p className="text-[11px] text-(--color-grey-vibrant)">{tUi("privateListDesc")}</p>
              </div>
              <input type="checkbox" checked={newListIsPrivate} onChange={(e) => setNewListIsPrivate(e.target.checked)} className="size-4 rounded accent-primary cursor-pointer" />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setCreateDialogOpen(false)} className="rounded-xl">
                Cancel
              </Button>
              <Button type="submit" disabled={!newListName.trim() || creating} className="rounded-xl font-semibold text-white bg-(--color-primary-vibrant) hover:bg-(--color-primary-vibrant)/90">
                {creating ? <IconLoader2 className="size-4 animate-spin" /> : "Create List"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ==================================================================== */}
      {/* MODAL 2: COLLABORATORS MANAGEMENT DIALOG                             */}
      {/* ==================================================================== */}
      <Dialog open={collaboratorsDialogOpen} onOpenChange={setCollaboratorsDialogOpen}>
        <DialogContent size="l" className="p-5 sm:p-6">
          <div className="space-y-5">
            <DialogHeader>
              <DialogTitle className="gap-2 flex items-center">
                <IconUsers className="size-5 text-(--color-primary-vibrant)" />
                <span>{tUi("listCollaborators")}</span>
              </DialogTitle>
            </DialogHeader>

            {/* Add Collaborator Form */}
            <form onSubmit={handleAddCollaborator} className="space-y-3 rounded-xl p-3.5 border border-(--border) bg-(--surface)/60">
              <h4 className="text-xs font-semibold text-(--foreground)">{tUi("inviteCollaborator")}</h4>
              <div className="gap-2 flex">
                <Input type="text" placeholder={tUi("searchUsernamePlaceholder")} value={collabSearchUsername} onChange={(e) => setCollabSearchUsername(e.target.value)} required className="h-8.5 rounded-xl text-xs flex-1" />

                <select value={collabRole} onChange={(e) => setCollabRole(e.target.value as any)} className="h-8.5 rounded-xl px-2.5 text-xs border border-(--border) bg-(--surface) text-(--foreground)">
                  <option value="EDITOR">Editor (Can edit)</option>
                  <option value="VIEWER">Viewer (View only)</option>
                </select>

                <Button type="submit" size="s" disabled={!collabSearchUsername.trim() || invitingCollab} className="h-8.5 rounded-xl font-semibold text-white bg-(--color-primary-vibrant) hover:bg-(--color-primary-vibrant)/90">
                  {invitingCollab ? <IconLoader2 className="size-3.5 animate-spin" /> : <IconUserPlus className="size-3.5" />}
                  <span>{tUi("invite")}</span>
                </Button>
              </div>
              <p className="text-[11px] text-(--color-grey-vibrant)">{tUi("collaboratorRolesHint")}</p>
            </form>

            {/* Existing Collaborators List with Role Selector */}
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-(--foreground)">{tUi("currentCollaborators")}</h4>
              {collaboratorsLoading ? (
                <div className="h-24 flex items-center justify-center text-(--color-grey-vibrant)">
                  <IconLoader2 className="size-5 animate-spin text-(--color-primary-vibrant)" />
                </div>
              ) : collaborators.length === 0 ? (
                <p className="rounded-xl p-4 text-xs border border-(--border) bg-(--surface)/30 text-center text-(--color-grey-vibrant)">{tUi("noCollaborators")}</p>
              ) : (
                <div className="space-y-2">
                  {collaborators.map((collab) => (
                    <div key={collab.id} className="rounded-xl p-2.5 flex items-center justify-between border border-(--border) bg-(--surface)/50">
                      <div className="gap-2.5 flex items-center">
                        <div className="size-8 relative overflow-hidden rounded-full border border-(--border) bg-(--accent)">
                          {collab.user?.avatarUrl ? (
                            <Image src={collab.user.avatarUrl} alt={collab.user.username} fill className="object-cover" sizes="32px" />
                          ) : (
                            <div className="text-xs font-bold flex size-full items-center justify-center text-(--color-grey-vibrant)">{collab.user?.username?.charAt(0).toUpperCase()}</div>
                          )}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-(--foreground)">{collab.user?.displayName || collab.user?.username}</p>
                          <p className="text-[10px] text-(--color-grey-vibrant)">@{collab.user?.username}</p>
                        </div>
                      </div>

                      <div className="gap-2 flex items-center">
                        {/* Owner can change role directly */}
                        <select
                          value={collab.role}
                          onChange={(e) => handleUpdateCollaboratorRole(collab.id, e.target.value as any)}
                          className="h-7 px-2 font-semibold rounded-lg border border-(--border) bg-(--surface) text-[11px] text-(--foreground)"
                        >
                          <option value="EDITOR">{tUi("roleEditor")}</option>
                          <option value="VIEWER">{tUi("roleViewer")}</option>
                        </select>

                        <Button variant="ghost" size="xs" iconOnly onClick={() => handleRemoveCollaborator(collab.id, collab.user.username)} className="size-7 rounded-lg text-(--color-grey-vibrant) hover:text-negative-vibrant">
                          <IconTrash className="size-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCollaboratorsDialogOpen(false)} className="rounded-xl">
                Close
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
