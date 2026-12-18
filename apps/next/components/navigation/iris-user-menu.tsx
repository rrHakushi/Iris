"use client"

import React, { useState, useEffect, useMemo, useCallback } from "react"
import dynamic from "next/dynamic"
import Link from "next/link"
import { useSession, signIn, signOut } from "@NamelessLiberty/eleuthia/context/session-context"
import { useTranslations } from "next-intl"
import { usePathname } from "next/navigation"
import { useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import {
  Avatar,
  AvatarFallback,
  AvatarFrame,
  AvatarImage,
  Badge,
  Button,
  ColorSelector,
  Dropdown,
  DropdownCheckboxItem,
  DropdownContent,
  DropdownItem,
  DropdownLabel,
  DropdownSeparator,
  DropdownSub,
  DropdownSubContent,
  DropdownSubTrigger,
  DropdownTrigger,
  IconSelector,
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  toast,
  resolveColorValue,
  formatMediaTime,
} from "@NamelessLiberty/hephaestus"
import type { ButtonVariant } from "@NamelessLiberty/hephaestus"
import {
  IconAdjustmentsHorizontal,
  IconBell,
  IconBroadcast,
  IconCheck,
  IconChecks,
  IconChevronLeft,
  IconChevronRight,
  IconDotsVertical,
  IconEdit,
  IconFilter,
  IconFolder,
  IconLanguage,
  IconLock,
  IconLockOpen,
  IconLogin,
  IconLogout,
  IconMoon,
  IconMoonStars,
  IconPin,
  IconPinFilled,
  IconPlayerPause,
  IconPlayerPlay,
  IconPlus,
  IconSearch,
  IconSend,
  IconSettings,
  IconShieldLock,
  IconSun,
  IconTrash,
  IconUserPlus,
  IconUsers,
  IconBookmark,
  IconVolume,
  IconVolumeOff,
  IconX,
} from "@NamelessLiberty/hephaestus/icons"
import { useIrisSidebar } from "./sidebar-provider"
import { IrisSidebarUserCard } from "./iris-sidebar-user-card"
import type { IrisSettingsCategory } from "./iris-settings-modal"

const IrisSettingsModal = dynamic(() => import("./iris-settings-modal").then((m) => m.IrisSettingsModal), { ssr: false })
import { UnlockVaultDialog } from "@NamelessLiberty/akaromi"
import { getDisplayNameEffectClasses, getDisplayNameStyleCss, getProfileCustomization } from "@NamelessLiberty/shared"
import { Number as NumberUtils } from "@NamelessLiberty/hephaestus/lib/number"
import { useNotifications } from "@NamelessLiberty/eleuthia/context/notification-context"
import { useGlobalMediaPlayer } from "@NamelessLiberty/borealis/library/global-media-player-provider"
import { useUser } from "@NamelessLiberty/eleuthia/context/user-context"
import { useEncryption } from "@NamelessLiberty/akaromi/context/encryption-context"
import { deriveVaultKey, safeDecryptText, safeEncryptText } from "@/lib/client-encryption"
import { useLocale } from "next-intl"
import { locales, localeNames, type Locale } from "@/i18n/routing"
import { useIrisApps, renderIrisAppIcon, type IrisApp } from "@/config/irisApps"
import { renderBookmarkIcon, BOOKMARK_ICON_OPTIONS } from "@/config/bookmark-icons"
import { elysia } from "@/lib/elysia"
import { hasPermission } from "@NamelessLiberty/permissions"
import { type UserBookmark } from "@NamelessLiberty/shared"
import { useDevice } from "@NamelessLiberty/hephaestus"
import { cn } from "@NamelessLiberty/hephaestus"
function isBookmarkActive(currentPath: string, bookmarkUrl?: string): boolean {
  if (!bookmarkUrl) return false
  const normCurrent = currentPath.replace(/\/$/, "") || "/"
  let targetPath = bookmarkUrl

  try {
    if (bookmarkUrl.startsWith("http://") || bookmarkUrl.startsWith("https://")) {
      if (typeof window !== "undefined" && window.location.href === bookmarkUrl) {
        return true
      }
      const parsed = new URL(bookmarkUrl)
      targetPath = parsed.pathname
    } else {
      if (bookmarkUrl.includes("?") || bookmarkUrl.includes("#")) {
        if (typeof window !== "undefined" && `${window.location.pathname}${window.location.search}${window.location.hash}` === bookmarkUrl) {
          return true
        }
        targetPath = bookmarkUrl.split("?")[0]?.split("#")[0] || "/"
      }
    }
  } catch {
    // ignore
  }

  const normTarget = targetPath.replace(/\/$/, "") || "/"
  return normCurrent === normTarget
}

// In-memory module cache for bookmarks across navigation and sidebar instances
let cachedBookmarks: UserBookmark[] | null = null
let cachedServerGroups: string[] | null = null
let inFlightBookmarksPromise: Promise<{
  bookmarks: UserBookmark[]
  groups: string[]
} | null> | null = null

interface UserMenuFriendItem {
  id: string
  friendId: string
  nickname: string | null
  user: {
    id: string
    username: string
    customization: any
  }
}

interface UserMenuIncomingRequest {
  id: string
  senderId: string
  message: string | null
  sender: {
    id: string
    username: string
    customization: any
  }
}

interface UserMenuOutgoingRequest {
  id: string
  receiverId: string
  message: string | null
  receiver: {
    id: string
    username: string
    customization: any
  }
}

interface UserMenuBlockedUser {
  id: string
  blockedId: string
  blocked: {
    id: string
    username: string
    customization: any
  }
}

function mapNotificationActionVariant(variant?: "default" | "destructive" | "outline" | "secondary"): ButtonVariant | undefined {
  if (!variant || variant === "default") return undefined
  return variant
}

export interface IrisUserMenuProps {
  onOpenSettings?: () => void
  placement?: any
  className?: string
  triggerVariant?: "card" | "avatar" | "responsive"
}

export function IrisUserMenu({ onOpenSettings, placement, className, triggerVariant = "card" }: IrisUserMenuProps): React.JSX.Element {
  const t = useTranslations("navigation.userMenu")
  const tApp = useTranslations("navigation.appMenu")
  const tNotif = useTranslations("navigation.notifications")
  const { data: session, status } = useSession()
  const { user } = useUser()
  const { isActive: isEncryptionActive, lockVault } = useEncryption()
  const [unlockVaultOpen, setUnlockVaultOpen] = useState(false)
  const {
    notifications,
    filteredNotifications,
    unreadCount,
    filters,
    updateFilter,
    isModalOpen: notificationsOpen,
    setIsModalOpen: setNotificationsOpen,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    deleteAllNotifications,
    submitAction,
    refresh: refreshNotifications,
  } = useNotifications()
  const { remotePlayback, dismissRemotePlayback, sendRemoteCommand, playRemoteHere } = useGlobalMediaPlayer()
  const { theme: activeTheme, setTheme } = useTheme()
  const { position } = useIrisSidebar()
  const isRight = position === "right"
  const isTop = position === "top"
  const isBottom = position === "bottom"

  const [menuOpen, setMenuOpen] = useState(false)
  const [activeTab, setActiveTab] = useState("bookmarks")
  const [notifSubmittingIds, setNotifSubmittingIds] = useState<Record<string, boolean>>({})
  const [notifActionInputs, setNotifActionInputs] = useState<Record<string, Record<string, string>>>({})
  const [friendsSubTab, setFriendsSubTab] = useState<"friends" | "requests" | "add" | "blocked">("friends")
  const [friendsList, setFriendsList] = useState<UserMenuFriendItem[]>([])
  const [incomingRequests, setIncomingRequests] = useState<UserMenuIncomingRequest[]>([])
  const [outgoingRequests, setOutgoingRequests] = useState<UserMenuOutgoingRequest[]>([])
  const [blockedUsers, setBlockedUsers] = useState<UserMenuBlockedUser[]>([])
  const [friendsSearchQuery, setFriendsSearchQuery] = useState("")
  const [friendsLoading, setFriendsLoading] = useState(false)
  const [friendActionLoadingIds, setFriendActionLoadingIds] = useState<Record<string, boolean>>({})
  const [addFriendUsername, setAddFriendUsername] = useState("")
  const [addFriendMessage, setAddFriendMessage] = useState("")
  const [isSendingFriendRequest, setIsSendingFriendRequest] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settingsDefaultCategory, setSettingsDefaultCategory] = useState<IrisSettingsCategory>("profile")

  // Global listener allowing any UI component to open Settings to a specific tab
  useEffect(() => {
    const handleOpenSettings = (e: Event) => {
      const customEvent = e as CustomEvent<{ category?: IrisSettingsCategory }>
      if (customEvent.detail?.category) {
        setSettingsDefaultCategory(customEvent.detail.category)
      }
      setSettingsOpen(true)
    }
    window.addEventListener("iris-open-settings", handleOpenSettings)
    return () => {
      window.removeEventListener("iris-open-settings", handleOpenSettings)
    }
  }, [])

  // Apps & Bookmarks State
  const pathname = usePathname() || "/"
  const irisApps = useIrisApps()
  const isAuthenticated = status === "authenticated" && Boolean(session?.user)
  const userPermissions = (session?.user as any)?.permissions ?? null

  const visibleApps = useMemo((): IrisApp[] => {
    return irisApps.filter((app: IrisApp): boolean => {
      if (!app.permissions) return true
      return hasPermission(userPermissions, app.permissions, "any")
    })
  }, [irisApps, userPermissions])

  const activeApp = useMemo(() => {
    const current = visibleApps.find((app) => (app.href !== "/" ? pathname.startsWith(app.href) : pathname === "/"))
    return current || visibleApps[0] || irisApps[0]
  }, [pathname, visibleApps, irisApps])

  const { secretKey, isActive } = useEncryption()
  const vaultKey = useMemo(() => (isActive && secretKey ? deriveVaultKey(secretKey) : null), [isActive, secretKey])

  const [bookmarks, setBookmarks] = useState<UserBookmark[]>(() => cachedBookmarks ?? [])
  const [serverGroups, setServerGroups] = useState<string[]>(() => cachedServerGroups ?? [])
  const [searchQuery, setSearchQuery] = useState("")
  const [filterAppIds, setFilterAppIds] = useState<string[]>([])
  const [filterGroups, setFilterGroups] = useState<string[]>([])
  const [bookmarkDialogOpen, setBookmarkDialogOpen] = useState(false)
  const [editingBookmark, setEditingBookmark] = useState<UserBookmark | null>(null)
  const [bmTitle, setBmTitle] = useState("")
  const [bmUrl, setBmUrl] = useState("")
  const [bmIcon, setBmIcon] = useState("bookmark")
  const [bmColor, setBmColor] = useState("#6366f1")
  const [bmPinned, setBmPinned] = useState(false)
  const [bmAppId, setBmAppId] = useState("")
  const [bmGroup, setBmGroup] = useState("")
  const [bmCreatingNewGroup, setBmCreatingNewGroup] = useState(false)
  const [bmSubmitting, setBmSubmitting] = useState(false)
  const [bmDeleting, setBmDeleting] = useState(false)
  const [bmError, setBmError] = useState<string | null>(null)

  // Sync bookmarks & groups from backend database
  const fetchBookmarks = useCallback(
    async (force = false) => {
      if (!isAuthenticated) {
        cachedBookmarks = null
        cachedServerGroups = null
        setBookmarks([])
        setServerGroups([])
        return
      }

      if (!force && cachedBookmarks !== null && cachedServerGroups !== null) {
        setBookmarks(cachedBookmarks)
        setServerGroups(cachedServerGroups)
        return
      }

      if (inFlightBookmarksPromise) {
        const result = await inFlightBookmarksPromise
        if (result) {
          setBookmarks(result.bookmarks)
          setServerGroups(result.groups)
        }
        return
      }

      inFlightBookmarksPromise = (async () => {
        try {
          const { data, error } = await elysia.eleuthia.bookmarks.get({
            query: { limit: 50 },
          })
          if (error || !data) return null

          const rawList = (data.bookmarks as unknown as UserBookmark[]) || []
          const list = rawList.map((b) => ({
            ...b,
            title: safeDecryptText(b.title, vaultKey),
            url: safeDecryptText(b.url, vaultKey),
          }))
          const groups = (data.groups as string[]) || []

          cachedBookmarks = list
          cachedServerGroups = groups
          return { bookmarks: list, groups }
        } catch (err) {
          console.error("Failed to load bookmarks:", err)
          return null
        } finally {
          inFlightBookmarksPromise = null
        }
      })()

      const result = await inFlightBookmarksPromise
      if (result) {
        setBookmarks(result.bookmarks)
        setServerGroups(result.groups)
      }
    },
    [isAuthenticated]
  )

  useEffect(() => {
    if (!isAuthenticated) {
      cachedBookmarks = null
      cachedServerGroups = null
      setBookmarks([])
      setServerGroups([])
      return
    }
    if (menuOpen || cachedBookmarks !== null) {
      fetchBookmarks()
    }
  }, [isAuthenticated, menuOpen, fetchBookmarks])

  // Re-decrypt bookmarks if vaultKey activates after initial fetch
  useEffect(() => {
    if (vaultKey) {
      setBookmarks((prev) =>
        prev.map((b) => ({
          ...b,
          title: safeDecryptText(b.title, vaultKey),
          url: safeDecryptText(b.url, vaultKey),
        }))
      )
    }
  }, [vaultKey])

  // Automatically open settings on connections tab and alert on OAuth return
  useEffect(() => {
    if (typeof window === "undefined") return
    const params = new URLSearchParams(window.location.search)
    const statusParam = params.get("status")
    const connectedParam = params.get("connected")
    const errorParam = params.get("error")
    const provider = params.get("provider") || connectedParam
    const tab = params.get("tab") || params.get("openSettings")

    if (statusParam || connectedParam || errorParam || tab === "connections" || provider) {
      if ((statusParam === "connected" || connectedParam) && provider) {
        toast.success(`Successfully connected to ${provider}!`)
      } else if (statusParam === "error" || errorParam) {
        const msg = params.get("message") || errorParam
        toast.error(msg ? decodeURIComponent(msg) : "Connection failed")
      }

      setSettingsDefaultCategory("connections")
      setSettingsOpen(true)

      const cleanUrl = new URL(window.location.href)
      cleanUrl.searchParams.delete("status")
      cleanUrl.searchParams.delete("connected")
      cleanUrl.searchParams.delete("error")
      cleanUrl.searchParams.delete("provider")
      cleanUrl.searchParams.delete("message")
      cleanUrl.searchParams.delete("tab")
      cleanUrl.searchParams.delete("openSettings")
      window.history.replaceState({}, document.title, cleanUrl.pathname + (cleanUrl.search ? cleanUrl.search : ""))
    }
  }, [])

  const router = useRouter()
  const currentLocale = useLocale() as Locale
  const localeMeta = localeNames[currentLocale] ?? localeNames.en

  const displayName = user?.displayName || user?.username
  const userEmail = user?.email
  const username = user?.username
  const userId = user?.id || session?.user?.id

  const { isMobile } = useDevice()

  const resolvedPlacement = useMemo(() => {
    if (placement) return placement
    if (isMobile) return "top"
    if (isTop) return "bottom end"
    if (isBottom) return "top end"
    return isRight ? "left bottom" : "right bottom"
  }, [placement, isMobile, isTop, isBottom, isRight])

  const handleSelectLanguage = (nextLocale: Locale) => {
    if (!nextLocale || nextLocale === currentLocale) return
    document.cookie = `NEXT_LOCALE=${nextLocale}; path=/; max-age=31536000; SameSite=Lax`
    router.refresh()
  }

  // Sorted bookmarks: Pinned first, then order
  const sortedBookmarks = useMemo((): UserBookmark[] => {
    return [...bookmarks].sort((a, b) => {
      if (a.pinned && !b.pinned) return -1
      if (!a.pinned && b.pinned) return 1
      const orderA = typeof a.order === "number" ? a.order : 0
      const orderB = typeof b.order === "number" ? b.order : 0
      if (orderA !== orderB) return orderA - orderB
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0
      return timeA - timeB
    })
  }, [bookmarks])

  // Existing groups
  const existingGroups = useMemo(() => {
    const set = new Set<string>()
    serverGroups.forEach((g) => {
      if (g && g.trim()) set.add(g.trim())
    })
    bookmarks.forEach((b) => {
      if (b.group && b.group.trim()) {
        set.add(b.group.trim())
      }
    })
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [bookmarks, serverGroups])

  // Filtered bookmarks matching search query, app filter, and group filter
  const filteredBookmarks = useMemo((): UserBookmark[] => {
    return sortedBookmarks.filter((b) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim()
        const matchesTitle = b.title.toLowerCase().includes(q)
        const matchesUrl = b.url.toLowerCase().includes(q)
        const matchesGroup = b.group ? b.group.toLowerCase().includes(q) : false
        if (!matchesTitle && !matchesUrl && !matchesGroup) return false
      }

      if (filterAppIds.length > 0) {
        const matchesAnyApp = filterAppIds.some((appId) => {
          if (b.appId) return b.appId === appId
          const matchingApp = visibleApps.find((a) => a.id === appId)
          if (!matchingApp) return false
          const matchesIcon = b.icon === `app:${matchingApp.id}` || b.icon === matchingApp.id
          const matchesHref = matchingApp.href !== "/" && b.url.includes(matchingApp.href)
          return matchesIcon || matchesHref
        })
        if (!matchesAnyApp) return false
      }

      if (filterGroups.length > 0) {
        const matchesAnyGroup = filterGroups.some((grp) => {
          if (grp === "ungrouped") return !b.group || !b.group.trim()
          return Boolean(b.group && b.group.trim().toLowerCase() === grp.trim().toLowerCase())
        })
        if (!matchesAnyGroup) return false
      }

      return true
    })
  }, [sortedBookmarks, searchQuery, filterAppIds, filterGroups, visibleApps])

  // Separate pinned vs standard bookmarks for clean boxes
  const pinnedFilteredBookmarks = useMemo(() => {
    return filteredBookmarks.filter((b) => b.pinned)
  }, [filteredBookmarks])

  const otherFilteredBookmarks = useMemo(() => {
    return filteredBookmarks.filter((b) => !b.pinned)
  }, [filteredBookmarks])

  const handleOpenAddDialog = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setEditingBookmark(null)
    setBmError(null)
    const initialAppId = activeApp?.id || ""
    const initialIcon = initialAppId ? (initialAppId.startsWith("app:") ? initialAppId : `app:${initialAppId}`) : "bookmark"
    const initialColor = activeApp?.color || "#6366f1"
    const initialUrl = typeof window !== "undefined" ? window.location.href : "/"
    setBmTitle("")
    setBmUrl(initialUrl)
    setBmIcon(initialIcon)
    setBmColor(initialColor)
    setBmPinned(false)
    setBmAppId(initialAppId)
    setBmGroup("")
    setBmCreatingNewGroup(false)
    setBookmarkDialogOpen(true)
  }

  const handleOpenEditDialog = (bm: UserBookmark, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault()
      e.stopPropagation()
    }
    setEditingBookmark(bm)
    setBmError(null)
    setBmTitle(bm.title || "")
    setBmUrl(bm.url || "")
    setBmIcon(bm.icon || "bookmark")
    setBmColor(bm.color || activeApp?.color || "#6366f1")
    setBmPinned(Boolean(bm.pinned))
    setBmAppId(bm.appId || activeApp?.id || "")
    setBmGroup(bm.group || "")
    setBmCreatingNewGroup(false)
    setBookmarkDialogOpen(true)
  }

  const handleSubmitBookmarkForm = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!bmTitle.trim()) {
      setBmError(tApp("bookmarkTitlePlaceholder"))
      return
    }
    if (!bmUrl.trim()) {
      setBmError(tApp("bookmarkUrlPlaceholder"))
      return
    }
    setBmSubmitting(true)
    setBmError(null)
    try {
      await handleSaveBookmark({
        id: editingBookmark?.id,
        title: bmTitle.trim(),
        url: bmUrl.trim(),
        icon: bmIcon,
        color: bmColor,
        pinned: bmPinned,
        appId: bmAppId || undefined,
        group: bmGroup.trim() || undefined,
      })
      setBookmarkDialogOpen(false)
    } catch (err: unknown) {
      setBmError(err instanceof Error ? err.message : "Failed to save bookmark")
    } finally {
      setBmSubmitting(false)
    }
  }

  const handleDeleteBookmark = async (id: string, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault()
      e.stopPropagation()
    }
    if (!isAuthenticated) return

    const { error } = await elysia.eleuthia.bookmarks({ bookmarkId: id }).delete()

    if (error) {
      toast.error(tApp("failedDeleteBookmark"))
      return
    }

    const updated = bookmarks.filter((b) => b.id !== id)
    setBookmarks(updated)
    cachedBookmarks = updated
    toast.success(tApp("bookmarkDeleted"))
  }

  const handleTogglePin = async (bm: UserBookmark, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault()
      e.stopPropagation()
    }
    if (!isAuthenticated) return

    const newPinned = !bm.pinned
    const updated = bookmarks.map((b) => (b.id === bm.id ? { ...b, pinned: newPinned } : b))
    setBookmarks(updated)
    cachedBookmarks = updated

    try {
      await elysia.eleuthia.bookmarks({ bookmarkId: bm.id }).patch({
        pinned: newPinned,
      })
    } catch {
      // revert on error
      setBookmarks(bookmarks)
      cachedBookmarks = bookmarks
    }
  }

  const handleSaveBookmark = async (data: { id?: string; title: string; url: string; icon?: string; color?: string; pinned?: boolean; appId?: string; group?: string }) => {
    if (data.id) {
      if (isAuthenticated) {
        const { data: resData, error } = await elysia.eleuthia.bookmarks({ bookmarkId: data.id }).patch({
          title: safeEncryptText(data.title, vaultKey),
          url: safeEncryptText(data.url, vaultKey),
          icon: data.icon,
          color: data.color,
          pinned: data.pinned,
          appId: data.appId,
          group: data.group,
        })
        if (error || !resData?.bookmark) {
          throw new Error("Failed to update bookmark")
        }
        const savedBookmark: UserBookmark = {
          ...(resData.bookmark as unknown as UserBookmark),
          title: data.title.trim(),
          url: data.url.trim(),
        }
        const updatedList = bookmarks.map((b) => (b.id === data.id ? savedBookmark : b))
        setBookmarks(updatedList)
        cachedBookmarks = updatedList
        if (data.group && data.group.trim()) {
          const newGroups = Array.from(new Set([...serverGroups, data.group.trim()]))
          setServerGroups(newGroups)
          cachedServerGroups = newGroups
        }
        toast.success(tApp("bookmarkUpdated"))
      }
    } else {
      if (isAuthenticated) {
        const { data: resData, error } = await elysia.eleuthia.bookmarks.post({
          title: safeEncryptText(data.title, vaultKey),
          url: safeEncryptText(data.url, vaultKey),
          icon: data.icon,
          color: data.color,
          pinned: data.pinned,
          appId: data.appId,
          group: data.group,
        })
        if (error || !resData?.bookmark) {
          throw new Error("Failed to create bookmark")
        }
        const createdBookmark: UserBookmark = {
          ...(resData.bookmark as unknown as UserBookmark),
          title: data.title.trim(),
          url: data.url.trim(),
        }
        const updatedList = [...bookmarks, createdBookmark]
        setBookmarks(updatedList)
        cachedBookmarks = updatedList
        if (data.group && data.group.trim()) {
          const newGroups = Array.from(new Set([...serverGroups, data.group.trim()]))
          setServerGroups(newGroups)
          cachedServerGroups = newGroups
        }
        toast.success(tApp("bookmarkCreated"))
      }
    }
  }

  const fetchFriendsData = useCallback(async () => {
    if (!isAuthenticated) {
      setFriendsList([])
      setIncomingRequests([])
      setOutgoingRequests([])
      setBlockedUsers([])
      return
    }
    setFriendsLoading(true)
    try {
      const res = await elysia.eleuthia.friends.get({ query: { limit: 50 } })
      if (!res.error && res.data?.success) {
        setFriendsList((res.data.friends as unknown as UserMenuFriendItem[]) || [])
        setIncomingRequests((res.data.incomingRequests as unknown as UserMenuIncomingRequest[]) || [])
        setOutgoingRequests((res.data.outgoingRequests as unknown as UserMenuOutgoingRequest[]) || [])
        setBlockedUsers((res.data.blockedUsers as unknown as UserMenuBlockedUser[]) || [])
      }
    } catch {
      // ignore
    } finally {
      setFriendsLoading(false)
    }
  }, [isAuthenticated])

  useEffect(() => {
    if (notificationsOpen) {
      setActiveTab("notifications")
      setMenuOpen(true)
      setNotificationsOpen(false)
    }
  }, [notificationsOpen, setNotificationsOpen])

  useEffect(() => {
    if (menuOpen && activeTab === "notifications") {
      void refreshNotifications()
    }
    if (menuOpen && activeTab === "friends") {
      void fetchFriendsData()
    }
  }, [menuOpen, activeTab, refreshNotifications, fetchFriendsData])

  useEffect(() => {
    if (isAuthenticated) {
      void fetchFriendsData()
    }
  }, [isAuthenticated, fetchFriendsData])

  const filteredFriendsList = useMemo(() => {
    const q = friendsSearchQuery.trim().toLowerCase()
    if (!q) return friendsList
    return friendsList.filter((f) => {
      const profile = getProfileCustomization(f.user.customization)
      const dn = (profile.displayName || "").toLowerCase()
      const un = f.user.username.toLowerCase()
      const nn = (f.nickname || "").toLowerCase()
      return dn.includes(q) || un.includes(q) || nn.includes(q)
    })
  }, [friendsList, friendsSearchQuery])

  if (!session?.user) {
    return (
      <Button
        variant="ghost"
        className={cn("h-10 w-full cursor-pointer justify-start gap-2.5 rounded-2xl px-3 group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0", className)}
        onClick={() => {
          setMenuOpen(false)
          signIn()
        }}
      >
        <IconLogin className="size-4 shrink-0" />
        <span className="truncate group-data-[collapsible=icon]:hidden">{t("logIn")}</span>
      </Button>
    )
  }

  const renderBookmarkCard = (bm: (typeof bookmarks)[number]) => {
    const isBmActive = isBookmarkActive(pathname, bm.url)
    const color = resolveColorValue(bm.color) || "var(--color-indigo-vibrant)"

    return (
      <div
        key={bm.id}
        className={cn(
          "group relative flex h-12 items-center gap-2 rounded-xl border border-(--border) bg-(--surface)/80 px-2.5 py-1.5 transition-all hover:bg-(--surface) hover:shadow-xs",
          isBmActive && "border-primary-vibrant/60"
        )}
      >
        <Link
          href={bm.url}
          onClick={() => setMenuOpen(false)}
          className="flex min-w-0 flex-1 items-center gap-2 pe-7 select-none"
          title={bm.title}
        >
          {/* Bookmark icon: direct icon with color, NO background card */}
          <div className="flex size-7 shrink-0 items-center justify-center transition-transform duration-200 group-hover:scale-110" style={{ color }}>
            {renderBookmarkIcon(bm.icon, "size-5")}
          </div>

          {/* Title only (shows full title on hover via title prop) */}
          <span className="truncate text-xs leading-normal font-semibold text-foreground" title={bm.title}>
            {bm.title}
          </span>
        </Link>

        {/* Subtle indicator when pinned and not hovered */}
        {bm.pinned && (
          <div className="pointer-events-none absolute end-2 top-1/2 flex -translate-y-1/2 items-center group-hover:hidden">
            <IconPinFilled className="size-3 text-primary-vibrant/70" />
          </div>
        )}

        {/* 3-dot options menu */}
        <div className="absolute end-1.5 top-1/2 z-10 flex -translate-y-1/2 items-center">
          <Dropdown>
            <DropdownTrigger
              variant="ghost"
              size="xs"
              iconOnly
              className="size-6 cursor-pointer rounded-lg p-0 text-grey-vibrant opacity-0 transition-opacity group-hover:opacity-100 hover:bg-accent hover:text-foreground"
              aria-label={tApp("options") || "Options"}
            >
              <IconDotsVertical className="size-3.5" />
            </DropdownTrigger>
            <DropdownContent side="bottom" align="end" offset={4} className="z-[80]! min-w-32 rounded-xl p-1 shadow-xl">
              <DropdownItem onClick={() => handleTogglePin(bm)} className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium">
                {bm.pinned ? (
                  <>
                    <IconPinFilled className="size-3.5 text-primary-vibrant" />
                    <span>{tApp("unpin") || "Unpin"}</span>
                  </>
                ) : (
                  <>
                    <IconPin className="size-3.5 text-grey-vibrant" />
                    <span>{tApp("pin") || "Pin"}</span>
                  </>
                )}
              </DropdownItem>
              <DropdownItem onClick={() => handleOpenEditDialog(bm)} className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium">
                <IconEdit className="size-3.5 text-grey-vibrant" />
                <span>{tApp("edit") || "Edit"}</span>
              </DropdownItem>
              <DropdownSeparator />
              <DropdownItem
                onClick={() => handleDeleteBookmark(bm.id)}
                className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-negative-vibrant hover:bg-negative-vibrant/10 hover:text-negative-vibrant focus:bg-negative-vibrant/10 focus:text-negative-vibrant"
              >
                <IconTrash className="size-3.5" />
                <span>{tApp("delete") || "Delete"}</span>
              </DropdownItem>
            </DropdownContent>
          </Dropdown>
        </div>
      </div>
    )
  }

  // User Card section
  const renderUserCard = (isCompact = false) => (
    <Link
      href={userId ? `/eleuthia/users/${userId}` : `/eleuthia`}
      onClick={() => setMenuOpen(false)}
      className={cn("group transition-all", isCompact ? "flex max-w-[200px] min-w-0 flex-1 items-center rounded-xl sm:max-w-[220px]" : "block w-full rounded-2xl")}
      title={t("viewProfile") || "View Profile"}
    >
      <IrisSidebarUserCard
        nameplateUrl={user?.nameplateUrl || user?.sidebarCardBackgroundUrl}
        avatarUrl={user?.avatarUrl}
        avatarFrame={user?.avatarFrame}
        displayName={displayName}
        displayNameStyle={user?.displayNameStyle}
        statusText={user?.statusText}
        username={username}
        email={userEmail}
        unreadCount={unreadCount}
        showChevrons={!isCompact}
        className={cn("w-full transition-colors", isCompact ? "border-0 bg-transparent px-2 py-1 shadow-none backdrop-blur-none hover:bg-(--accent)/60" : "border-(--border) bg-(--surface)/80 px-3.5 py-2.5 shadow-xs hover:bg-(--accent)/60")}
      />
    </Link>
  )

  // Icon-only Tab Switcher placed inside the toolbar
  const renderTabSwitcher = (isCompact = false) => {
    const triggerClass = cn(
      "relative cursor-pointer rounded-xl border border-border/40 bg-background/50 p-0 shadow-2xs transition-all hover:bg-background hover:text-primary-vibrant data-[state=active]:border-primary/40 data-[state=active]:bg-primary-vibrant/15 data-[state=active]:text-primary-vibrant",
      isCompact ? "size-8" : "size-9"
    )

    return (
      <TabsList className="gap-1 border-0 bg-transparent p-0">
        <Tooltip delayDuration={150}>
          <TooltipTrigger>
            <TabsTrigger value="bookmarks" className={triggerClass} aria-label={tApp("bookmarks")}>
              <IconBookmark className="size-4" />
            </TabsTrigger>
          </TooltipTrigger>
          <TooltipContent>{tApp("bookmarks")}</TooltipContent>
        </Tooltip>

        <Tooltip delayDuration={150}>
          <TooltipTrigger>
            <TabsTrigger value="notifications" className={triggerClass} aria-label={t("notifications")}>
              <IconBell className="size-4" />
              {unreadCount > 0 && (
                <span className="absolute -end-1 -top-1 flex size-4 items-center justify-center rounded-full bg-primary-vibrant text-[8px] font-bold text-primary-vibrant-foreground shadow-xs">
                  {NumberUtils.formatBadge(unreadCount, 2)}
                </span>
              )}
            </TabsTrigger>
          </TooltipTrigger>
          <TooltipContent>{t("notifications")}</TooltipContent>
        </Tooltip>

        <Tooltip delayDuration={150}>
          <TooltipTrigger>
            <TabsTrigger value="friends" className={triggerClass} aria-label={t("friends")}>
              <IconUsers className="size-4" />
              {incomingRequests.length > 0 && (
                <span className="absolute -end-1 -top-1 flex size-4 items-center justify-center rounded-full bg-primary-vibrant text-[8px] font-bold text-primary-vibrant-foreground shadow-xs">
                  {NumberUtils.formatBadge(incomingRequests.length, 2)}
                </span>
              )}
            </TabsTrigger>
          </TooltipTrigger>
          <TooltipContent>{t("friends")}</TooltipContent>
        </Tooltip>
      </TabsList>
    )
  }

  // Quick Action Toolbar: Icon-only Tabs + Merged (Vault + Theme + Language) Dropdown, Settings, Logout
  const renderToolbar = (isCompact = false) => (
    <div className={cn("flex items-center", isCompact ? "shrink-0 gap-1" : "w-full shrink-0 justify-around gap-1 rounded-2xl border border-(--border) bg-(--surface)/80 p-2 shadow-xs")}>
      {renderTabSwitcher(isCompact)}

      <div className="mx-0.5 h-5 w-px shrink-0 bg-border/60" />

      {/* Merged Preferences Dropdown (Vault, Theme, Language) */}
      <Dropdown>
        <Tooltip delayDuration={150}>
          <TooltipTrigger>
            <DropdownTrigger
              variant="ghost"
              size="xs"
              iconOnly
              className={cn("relative cursor-pointer rounded-xl border border-border/40 bg-background/50 shadow-2xs transition-all hover:bg-background hover:text-primary-vibrant", isCompact ? "size-8" : "size-9")}
              aria-label={t("preferences")}
            >
              <IconAdjustmentsHorizontal className="size-4" />
              {status === "authenticated" && (
                <span
                  className={cn(
                    "absolute end-1 top-1 size-1.5 rounded-full",
                    isEncryptionActive ? "bg-emerald-500" : "bg-amber-500"
                  )}
                />
              )}
            </DropdownTrigger>
          </TooltipTrigger>
          <TooltipContent>{t("vaultThemeLanguage")}</TooltipContent>
        </Tooltip>

        <DropdownContent side={isCompact ? "bottom" : "top"} align="end" offset={6} className="z-[80]! min-w-52 rounded-2xl p-1.5">
          {status === "authenticated" && (
            <>
              <DropdownItem
                onClick={() => {
                  if (isEncryptionActive) {
                    lockVault()
                    toast.info(t("vaultLockedToast") || "Encryption vault locked")
                  } else {
                    setUnlockVaultOpen(true)
                  }
                }}
                className="flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-xs"
              >
                <span className="flex items-center gap-2">
                  {isEncryptionActive ? (
                    <IconLockOpen className="size-3.5 text-emerald-500" />
                  ) : (
                    <IconLock className="size-3.5 text-amber-500" />
                  )}
                  <span className="font-medium">
                    {isEncryptionActive ? t("lockVault") : t("unlockVault")}
                  </span>
                </span>
                <Badge
                  variant={isEncryptionActive ? "secondary" : "outline"}
                  className={cn(
                    "h-4 px-1.5 py-0 text-[10px]",
                    isEncryptionActive ? "text-emerald-500" : "border-amber-500/40 text-amber-500"
                  )}
                >
                  {isEncryptionActive ? t("vaultUnlocked") : t("vaultLocked")}
                </Badge>
              </DropdownItem>
              <DropdownSeparator />
            </>
          )}

          {/* Theme Submenu */}
          <DropdownSub>
            <DropdownSubTrigger className="flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-1.5 text-xs">
              <span className="flex items-center gap-2">
                {activeTheme === "light" ? (
                  <IconSun className="size-3.5" />
                ) : activeTheme === "amoled" ? (
                  <IconMoonStars className="size-3.5" />
                ) : (
                  <IconMoon className="size-3.5" />
                )}
                <span>{t("theme")}</span>
              </span>
              <span className="mr-1 text-[10px] text-grey-vibrant">
                {activeTheme === "light" ? t("themeLight") : activeTheme === "amoled" ? t("themeAmoled") : t("themeDark")}
              </span>
            </DropdownSubTrigger>
            <DropdownSubContent className="z-[90]! min-w-36 rounded-2xl p-1.5">
              {[
                { id: "dark", label: t("themeDark"), icon: <IconMoon className="size-3.5" /> },
                { id: "light", label: t("themeLight"), icon: <IconSun className="size-3.5" /> },
                { id: "amoled", label: t("themeAmoled"), icon: <IconMoonStars className="size-3.5" /> },
              ].map((themeOption) => {
                const isCurrent = activeTheme === themeOption.id
                return (
                  <DropdownItem
                    key={themeOption.id}
                    onClick={() => setTheme(themeOption.id)}
                    className={cn("flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-1.5 text-xs", isCurrent && "font-semibold text-primary-vibrant")}
                  >
                    <span className="flex items-center gap-2">
                      {themeOption.icon}
                      <span>{themeOption.label}</span>
                    </span>
                    {isCurrent && <IconCheck className="size-3.5" />}
                  </DropdownItem>
                )
              })}
            </DropdownSubContent>
          </DropdownSub>

          {/* Language Submenu */}
          <DropdownSub>
            <DropdownSubTrigger className="flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-1.5 text-xs">
              <span className="flex items-center gap-2">
                <IconLanguage className="size-3.5" />
                <span>{t("language")}</span>
              </span>
              <span className="mr-1 text-xs">{localeMeta.flag}</span>
            </DropdownSubTrigger>
            <DropdownSubContent className="z-[90]! min-w-40 rounded-2xl p-1.5">
              {locales.map((loc) => {
                const meta = localeNames[loc]
                const isCurrent = loc === currentLocale
                return (
                  <DropdownItem key={loc} onClick={() => handleSelectLanguage(loc)} className={cn("flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-1.5 text-xs", isCurrent && "font-semibold text-primary-vibrant")}>
                    <span className="flex items-center gap-2">
                      <span>{meta.flag}</span>
                      <span>{meta.nativeName}</span>
                    </span>
                    {isCurrent && <IconCheck className="size-3.5" />}
                  </DropdownItem>
                )
              })}
            </DropdownSubContent>
          </DropdownSub>
        </DropdownContent>
      </Dropdown>

      {/* Settings */}
      <Tooltip delayDuration={150}>
        <TooltipTrigger>
          <Button
            variant="ghost"
            size="xs"
            iconOnly
            className={cn("cursor-pointer rounded-xl border border-border/40 bg-background/50 shadow-2xs transition-all hover:bg-background hover:text-primary-vibrant", isCompact ? "size-8" : "size-9")}
            onClick={() => {
              setMenuOpen(false)
              if (onOpenSettings) {
                onOpenSettings()
              } else {
                setSettingsDefaultCategory("profile")
                setSettingsOpen(true)
              }
            }}
            aria-label={t("settings")}
          >
            <IconSettings className="size-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{t("settings")}</TooltipContent>
      </Tooltip>

      {/* Logout */}
      <Tooltip delayDuration={150}>
        <TooltipTrigger>
          <Button
            variant="ghost"
            size="xs"
            iconOnly
            className={cn("cursor-pointer rounded-xl border border-rose-500/30 bg-background/50 text-rose-500 shadow-2xs transition-all hover:bg-rose-500/10 hover:text-rose-600", isCompact ? "size-8" : "size-9")}
            onClick={() => {
              setMenuOpen(false)
              signOut()
            }}
            aria-label={t("logOut")}
          >
            <IconLogout className="size-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{t("logOut")}</TooltipContent>
      </Tooltip>
    </div>
  )

  // Bookmarks Section
  const renderBookmarks = (isMobileSheet = false) => (
    <div className={cn("flex flex-col gap-2 rounded-2xl border border-(--border) bg-(--surface)/80 p-3 shadow-xs", isMobileSheet ? "min-h-0" : "min-h-0 flex-1 overflow-hidden")}>
      {/* Bookmarks Section Header */}
      <div className="flex shrink-0 items-center justify-between gap-3 px-1">
        <div className="flex shrink-0 items-center gap-1.5">
          <IconBookmark className="size-3.5 text-grey-vibrant" />
          <span className="text-[11px] font-bold tracking-wider text-grey-vibrant uppercase">
            {bookmarkDialogOpen ? (editingBookmark ? tApp("editBookmark") : tApp("newBookmark")) : tApp("bookmarks")}
          </span>
        </div>

        {/* Search Input in Bookmarks Header */}
        {isAuthenticated && !bookmarkDialogOpen && (bookmarks.length > 0 || searchQuery) && (
          <div className="relative flex max-w-[220px] flex-1 items-center">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={tApp("searchBookmarks")}
              className="h-7 w-full rounded-lg border border-border/50 bg-background/60 px-2.5 pe-6 text-[11px] font-normal text-foreground transition-all placeholder:text-grey-vibrant/60 focus:border-border focus:bg-background focus:ring-1 focus:ring-ring focus:outline-hidden"
            />
            {searchQuery && (
              <button type="button" onClick={() => setSearchQuery("")} className="absolute end-1.5 flex size-4 cursor-pointer items-center justify-center text-grey-vibrant hover:text-foreground" title={tApp("cancel")}>
                <IconX className="size-3" />
              </button>
            )}
          </div>
        )}

        {isAuthenticated && (
          <div className="flex shrink-0 items-center gap-1">
            {!bookmarkDialogOpen && (bookmarks.length > 0 || searchQuery) && (
              <Dropdown>
                <Tooltip delayDuration={150}>
                  <TooltipTrigger>
                    <DropdownTrigger
                      variant="ghost"
                      size="xs"
                      iconOnly
                      className={cn(
                        "relative size-7 cursor-pointer rounded-lg border border-border/50 bg-background/50 p-0 text-grey-vibrant transition-all hover:bg-background hover:text-foreground",
                        (filterAppIds.length > 0 || filterGroups.length > 0) && "border-primary/40 text-primary-vibrant"
                      )}
                      aria-label={tApp("filterBookmarks")}
                    >
                      <IconFilter className="size-3.5" />
                      {(filterAppIds.length > 0 || filterGroups.length > 0) && (
                        <span className="absolute -end-1 -top-1 flex size-3.5 items-center justify-center rounded-full bg-primary-vibrant text-[8px] font-bold text-primary-vibrant-foreground">
                          {filterAppIds.length + filterGroups.length}
                        </span>
                      )}
                    </DropdownTrigger>
                  </TooltipTrigger>
                  <TooltipContent>{t("filterAppsAndGroups")}</TooltipContent>
                </Tooltip>
                <DropdownContent side="bottom" align="end" offset={6} className="z-[80]! min-w-44 rounded-2xl p-1.5">
                  <DropdownSub>
                    <DropdownSubTrigger className="flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-1.5 text-xs">
                      <span className="flex items-center gap-2">
                        <IconBookmark className="size-3.5" />
                        <span>{tApp("allApps")}</span>
                      </span>
                      {filterAppIds.length > 0 && (
                        <span className="mr-1 rounded-full bg-primary-vibrant/15 px-1.5 text-[10px] font-bold text-primary-vibrant">
                          {filterAppIds.length}
                        </span>
                      )}
                    </DropdownSubTrigger>
                    <DropdownSubContent className="z-[90]! max-h-64 min-w-44 overflow-y-auto rounded-2xl p-1.5">
                      {visibleApps.map((app) => {
                        const checked = filterAppIds.includes(app.id)
                        return (
                          <DropdownCheckboxItem
                            key={app.id}
                            checked={checked}
                            onCheckedChange={() =>
                              setFilterAppIds((prev) => (prev.includes(app.id) ? prev.filter((id) => id !== app.id) : [...prev, app.id]))
                            }
                            className="rounded-xl py-1.5 text-xs"
                          >
                            <span className="flex items-center gap-2">
                              <span className="size-3.5 shrink-0">{renderIrisAppIcon(app, "size-3.5")}</span>
                              <span>{app.name}</span>
                            </span>
                          </DropdownCheckboxItem>
                        )
                      })}
                    </DropdownSubContent>
                  </DropdownSub>

                  <DropdownSub>
                    <DropdownSubTrigger className="flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-1.5 text-xs">
                      <span className="flex items-center gap-2">
                        <IconFolder className="size-3.5" />
                        <span>{tApp("allGroups")}</span>
                      </span>
                      {filterGroups.length > 0 && (
                        <span className="mr-1 rounded-full bg-primary-vibrant/15 px-1.5 text-[10px] font-bold text-primary-vibrant">
                          {filterGroups.length}
                        </span>
                      )}
                    </DropdownSubTrigger>
                    <DropdownSubContent className="z-[90]! max-h-64 min-w-44 overflow-y-auto rounded-2xl p-1.5">
                      <DropdownCheckboxItem
                        checked={filterGroups.includes("ungrouped")}
                        onCheckedChange={() =>
                          setFilterGroups((prev) => (prev.includes("ungrouped") ? prev.filter((g) => g !== "ungrouped") : [...prev, "ungrouped"]))
                        }
                        className="rounded-xl py-1.5 text-xs"
                      >
                        <span>{tApp("ungrouped")}</span>
                      </DropdownCheckboxItem>
                      {existingGroups.map((grp) => {
                        const checked = filterGroups.some((g) => g.toLowerCase() === grp.toLowerCase())
                        return (
                          <DropdownCheckboxItem
                            key={grp}
                            checked={checked}
                            onCheckedChange={() =>
                              setFilterGroups((prev) =>
                                prev.some((g) => g.toLowerCase() === grp.toLowerCase())
                                  ? prev.filter((g) => g.toLowerCase() !== grp.toLowerCase())
                                  : [...prev, grp]
                              )
                            }
                            className="rounded-xl py-1.5 text-xs"
                          >
                            <span className="flex items-center gap-2">
                              <IconFolder className="size-3.5 text-grey-vibrant" />
                              <span>{grp}</span>
                            </span>
                          </DropdownCheckboxItem>
                        )
                      })}
                    </DropdownSubContent>
                  </DropdownSub>

                  {(filterAppIds.length > 0 || filterGroups.length > 0) && (
                    <>
                      <DropdownSeparator />
                      <DropdownItem
                        onClick={() => {
                          setFilterAppIds([])
                          setFilterGroups([])
                        }}
                        className="flex cursor-pointer items-center justify-center rounded-xl py-1.5 text-xs font-medium text-grey-vibrant hover:text-foreground"
                      >
                        {tApp("clearFilters")}
                      </DropdownItem>
                    </>
                  )}
                </DropdownContent>
              </Dropdown>
            )}

            <Tooltip delayDuration={150}>
              <TooltipTrigger>
                <button
                  type="button"
                  onClick={(e) => (bookmarkDialogOpen ? setBookmarkDialogOpen(false) : handleOpenAddDialog(e))}
                  className={cn(
                    "flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border/50 bg-background/50 text-grey-vibrant transition-all hover:scale-105 hover:bg-background hover:text-foreground",
                    bookmarkDialogOpen && "border-primary-vibrant/50 text-primary-vibrant"
                  )}
                  aria-label={bookmarkDialogOpen ? tApp("cancel") : tApp("addBookmark")}
                >
                  {bookmarkDialogOpen ? <IconX className="size-4" /> : <IconPlus className="size-4" />}
                </button>
              </TooltipTrigger>
              <TooltipContent>{bookmarkDialogOpen ? tApp("cancel") : tApp("addBookmark")}</TooltipContent>
            </Tooltip>
          </div>
        )}
      </div>

      {/* Inline Add / Edit Bookmark Form (Minimal) */}
      {isAuthenticated && bookmarkDialogOpen ? (
        <div className={cn("rounded-xl border border-(--border) bg-(--surface)/50 p-3 shadow-2xs", isMobileSheet ? "min-h-0" : "flex min-h-0 flex-1 flex-col")}>
          <form onSubmit={handleSubmitBookmarkForm} className="flex min-h-0 flex-1 flex-col justify-between gap-2.5">
            <div className="space-y-2.5">
              {/* Live Card Preview + Pin Toggle */}
              <div className="flex items-center justify-between gap-2 rounded-xl border border-border/60 bg-background/50 px-3 py-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex size-7 shrink-0 items-center justify-center" style={{ color: resolveColorValue(bmColor) }}>
                    {renderBookmarkIcon(bmIcon, "size-5", { color: resolveColorValue(bmColor) })}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-foreground">{bmTitle || tApp("bookmarkTitlePlaceholder")}</div>
                    <div className="truncate text-[10px] text-grey-vibrant">{bmUrl || tApp("bookmarkUrlPlaceholder")}</div>
                  </div>
                </div>
                <Tooltip delayDuration={150}>
                  <TooltipTrigger>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      iconOnly
                      onClick={() => setBmPinned(!bmPinned)}
                      aria-label={tApp("pinToTop")}
                      className={cn(bmPinned && "text-primary-vibrant")}
                    >
                      {bmPinned ? <IconPinFilled className="size-4" /> : <IconPin className="size-4 text-grey-vibrant" />}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>{tApp("pinToTop")}</TooltipContent>
                </Tooltip>
              </div>

              {bmError && <div className="rounded-lg border border-destructive/40 bg-negative-vibrant/10 px-2.5 py-1 text-[11px] text-negative-vibrant">{bmError}</div>}

              {/* Title & URL */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Input size="s" value={bmTitle} onChange={(e) => setBmTitle(e.target.value)} placeholder={tApp("bookmarkTitlePlaceholder")} required />
                <Input size="s" value={bmUrl} onChange={(e) => setBmUrl(e.target.value)} placeholder={tApp("bookmarkUrlPlaceholder")} required />
              </div>

              {/* 2x2 Minimal Pickers: App, Group, Icon, Color */}
              <div className="grid grid-cols-2 gap-2">
                {/* App Dropdown */}
                <Dropdown>
                  <DropdownTrigger
                    variant="outline"
                    size="s"
                    className="h-8 w-full justify-between rounded-xl px-2.5 text-xs font-normal"
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      {bmAppId && visibleApps.find((a) => a.id === bmAppId) ? (
                        <>
                          <span className="size-3.5 shrink-0">{renderIrisAppIcon(visibleApps.find((a) => a.id === bmAppId)!, "size-3.5")}</span>
                          <span className="truncate">{visibleApps.find((a) => a.id === bmAppId)!.name}</span>
                        </>
                      ) : (
                        <span className="truncate text-grey-vibrant">{tApp("allApps")}</span>
                      )}
                    </span>
                  </DropdownTrigger>
                  <DropdownContent side="bottom" align="start" offset={4} className="z-[90]! min-w-44 rounded-2xl p-1.5">
                    <DropdownItem onClick={() => setBmAppId("")} className="flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-1.5 text-xs">
                      <span className="text-grey-vibrant">{tApp("noApp")}</span>
                      {!bmAppId && <IconCheck className="size-3.5 text-primary-vibrant" />}
                    </DropdownItem>
                    <DropdownSeparator />
                    {visibleApps.map((app) => (
                      <DropdownItem
                        key={app.id}
                        onClick={() => setBmAppId(app.id)}
                        className={cn("flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-1.5 text-xs", bmAppId === app.id && "font-semibold text-primary-vibrant")}
                      >
                        <span className="flex items-center gap-2">
                          <span className="size-3.5 shrink-0">{renderIrisAppIcon(app, "size-3.5")}</span>
                          <span>{app.name}</span>
                        </span>
                        {bmAppId === app.id && <IconCheck className="size-3.5" />}
                      </DropdownItem>
                    ))}
                  </DropdownContent>
                </Dropdown>

                {/* Group Dropdown */}
                <Dropdown>
                  <DropdownTrigger
                    variant="outline"
                    size="s"
                    className="h-8 w-full justify-between rounded-xl px-2.5 text-xs font-normal"
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      <IconFolder className="size-3.5 shrink-0 text-grey-vibrant" />
                      <span className={cn("truncate", !bmGroup && !bmCreatingNewGroup && "text-grey-vibrant")}>
                        {bmCreatingNewGroup ? (bmGroup || (tApp("newGroup") || "New group")) : (bmGroup || tApp("ungrouped"))}
                      </span>
                    </span>
                  </DropdownTrigger>
                  <DropdownContent side="bottom" align="end" offset={4} className="z-[90]! min-w-44 rounded-2xl p-1.5">
                    <DropdownItem
                      onClick={() => {
                        setBmCreatingNewGroup(false)
                        setBmGroup("")
                      }}
                      className="flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-1.5 text-xs"
                    >
                      <span className="text-grey-vibrant">{tApp("ungrouped")}</span>
                      {!bmGroup && !bmCreatingNewGroup && <IconCheck className="size-3.5 text-primary-vibrant" />}
                    </DropdownItem>
                    {existingGroups.length > 0 && <DropdownSeparator />}
                    {existingGroups.map((grp) => (
                      <DropdownItem
                        key={grp}
                        onClick={() => {
                          setBmCreatingNewGroup(false)
                          setBmGroup(grp)
                        }}
                        className={cn("flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-1.5 text-xs", !bmCreatingNewGroup && bmGroup === grp && "font-semibold text-primary-vibrant")}
                      >
                        <span className="flex items-center gap-2">
                          <IconFolder className="size-3.5 text-grey-vibrant" />
                          <span>{grp}</span>
                        </span>
                        {!bmCreatingNewGroup && bmGroup === grp && <IconCheck className="size-3.5" />}
                      </DropdownItem>
                    ))}
                    <DropdownSeparator />
                    <DropdownItem
                      onClick={() => {
                        setBmCreatingNewGroup(true)
                        setBmGroup("")
                      }}
                      className="flex cursor-pointer items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-medium text-primary-vibrant"
                    >
                      <IconPlus className="size-3.5" />
                      <span>{tApp("newGroup") || "New group"}</span>
                    </DropdownItem>
                  </DropdownContent>
                </Dropdown>

                {/* Icon Picker Popover */}
                <Popover>
                  <PopoverTrigger
                    variant="outline"
                    size="s"
                    className="h-8 w-full justify-start gap-2 rounded-xl px-2.5 text-xs font-normal"
                  >
                    <span className="flex size-4 shrink-0 items-center justify-center" style={{ color: resolveColorValue(bmColor) }}>
                      {renderBookmarkIcon(bmIcon, "size-4", { color: resolveColorValue(bmColor) })}
                    </span>
                    <span className="truncate text-grey-vibrant">{tApp("bookmarkIcon")}</span>
                  </PopoverTrigger>
                  <PopoverContent side="top" align="start" offset={6} className="z-[90]! w-72 rounded-2xl p-2.5 shadow-xl">
                    <IconSelector
                      value={bmIcon}
                      onValueChange={setBmIcon}
                      placeholder={tApp("searchIcons")}
                      extraItems={BOOKMARK_ICON_OPTIONS.filter((o) => o.type === "app").map((o) => ({
                        id: o.id,
                        label: o.label,
                        render: (cls) => o.customRender?.(cls),
                      }))}
                    />
                  </PopoverContent>
                </Popover>

                {/* Color Picker Popover */}
                <Popover>
                  <PopoverTrigger
                    variant="outline"
                    size="s"
                    className="h-8 w-full justify-start gap-2 rounded-xl px-2.5 text-xs font-normal"
                  >
                    <span
                      className="size-3.5 shrink-0 rounded-full border border-border/60"
                      style={{ backgroundColor: resolveColorValue(bmColor) }}
                    />
                    <span className="truncate text-grey-vibrant">{tApp("bookmarkColor")}</span>
                  </PopoverTrigger>
                  <PopoverContent side="top" align="end" offset={6} className="z-[90]! w-64 rounded-2xl p-2.5 shadow-xl">
                    <ColorSelector value={bmColor} onValueChange={setBmColor} allowCustom />
                  </PopoverContent>
                </Popover>
              </div>

              {bmCreatingNewGroup && (
                <Input size="s" value={bmGroup} onChange={(e) => setBmGroup(e.target.value)} placeholder={tApp("groupPlaceholder") || "New group name..."} autoFocus />
              )}
            </div>

            {/* Footer Actions */}
            <div className="flex items-center justify-between gap-2 pt-1">
              <div>
                {editingBookmark && (
                  <Button
                    type="button"
                    size="xs"
                    variant="destructive"
                    disabled={bmDeleting || bmSubmitting}
                    onClick={async () => {
                      setBmDeleting(true)
                      await handleDeleteBookmark(editingBookmark.id)
                      setBmDeleting(false)
                      setBookmarkDialogOpen(false)
                    }}
                    startIcon={<IconTrash className="size-3.5" />}
                  >
                    {tApp("delete") || "Delete"}
                  </Button>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <Button type="button" size="xs" variant="outline" disabled={bmSubmitting || bmDeleting} onClick={() => setBookmarkDialogOpen(false)}>
                  {tApp("cancel")}
                </Button>
                <Button type="submit" size="xs" disabled={bmSubmitting || bmDeleting} startIcon={<IconCheck className="size-3.5" />}>
                  {editingBookmark ? tApp("save") || "Save" : tApp("addBookmark")}
                </Button>
              </div>
            </div>
          </form>
        </div>
      ) : !isAuthenticated ? (
        <Button href="/auth/login" variant="ghost" className="h-auto w-full cursor-pointer justify-center gap-2 rounded-2xl border border-dashed border-border/70 py-3 text-xs font-medium text-grey-vibrant hover:text-foreground">
          <IconLogin className="size-4 shrink-0" />
          <span>{tApp("loginToUseBookmarks")}</span>
        </Button>
      ) : sortedBookmarks.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-border/60 bg-background/40 py-6 text-center">
          <IconBookmark className="mb-1.5 size-7 text-grey-vibrant/40" />
          <p className="text-xs font-medium text-grey-vibrant/70">{tApp("noSavedBookmarks")}</p>
          <button
            type="button"
            onClick={handleOpenAddDialog}
            className="mt-2.5 flex cursor-pointer items-center gap-1.5 rounded-xl border border-border/60 bg-accent/40 px-3.5 py-1.5 text-xs font-medium text-foreground transition-all hover:bg-accent"
          >
            <IconPlus className="size-3.5" />
            <span>{tApp("addBookmark")}</span>
          </button>
        </div>
      ) : filteredBookmarks.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-border/60 bg-background/40 py-5 text-center">
          <IconBookmark className="mb-1.5 size-6 text-grey-vibrant/40" />
          <p className="text-xs font-medium text-grey-vibrant/70">{tApp("noMatchingBookmarks")}</p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery("")
              setFilterAppIds([])
              setFilterGroups([])
            }}
            className="mt-2 flex cursor-pointer items-center gap-1.5 rounded-xl border border-border/60 bg-accent/40 px-3 py-1 text-xs font-medium text-foreground transition-all hover:bg-accent"
          >
            <IconX className="size-3.5" />
            <span>{tApp("clearFilters")}</span>
          </button>
        </div>
      ) : (
        /* Bookmarks Scrollable Card Box */
        <div className={cn("rounded-xl border border-(--border) bg-(--surface)/50 p-2 shadow-2xs", isMobileSheet ? "min-h-0" : "flex min-h-0 flex-1 flex-col")}>
          <div className={cn("no-scrollbar space-y-2.5 pr-0.5", isMobileSheet ? "" : "min-h-0 flex-1 overflow-y-auto")}>
            {pinnedFilteredBookmarks.length > 0 ? (
              <>
                {/* Pinned Bookmarks Section */}
                <div>
                  <div className="mb-1 flex items-center gap-1 px-1">
                    <IconPinFilled className="size-3 text-primary-vibrant" />
                    <span className="text-[10px] font-bold tracking-wider text-grey-vibrant uppercase">{tApp("pinned") || "Pinned"}</span>
                  </div>
                  <div className={cn("grid auto-rows-max content-start gap-2", isMobileSheet ? "grid-cols-2" : "grid-cols-3")}>{pinnedFilteredBookmarks.map((bm) => renderBookmarkCard(bm))}</div>
                </div>

                {/* Other Bookmarks Section */}
                {otherFilteredBookmarks.length > 0 && (
                  <div>
                    <div className="mb-1 flex items-center gap-1 px-1">
                      <IconBookmark className="size-3 text-grey-vibrant" />
                      <span className="text-[10px] font-bold tracking-wider text-grey-vibrant uppercase">{tApp("allBookmarks") || "Bookmarks"}</span>
                    </div>
                    <div className={cn("grid auto-rows-max content-start gap-2", isMobileSheet ? "grid-cols-2" : "grid-cols-3")}>{otherFilteredBookmarks.map((bm) => renderBookmarkCard(bm))}</div>
                  </div>
                )}
              </>
            ) : (
              /* All Bookmarks Grid */
              <div className={cn("grid auto-rows-max content-start gap-2", isMobileSheet ? "grid-cols-2" : "grid-cols-3")}>{filteredBookmarks.map((bm) => renderBookmarkCard(bm))}</div>
            )}
          </div>
        </div>
      )}
    </div>
  )

  const handleRespondFriendRequest = async (requestId: string, action: "ACCEPT" | "DECLINE") => {
    setFriendActionLoadingIds((prev) => ({ ...prev, [requestId]: true }))
    try {
      const res = await elysia.eleuthia.friends.requests({ requestId }).respond.post({ action })
      if (!res.error) {
        setIncomingRequests((prev) => prev.filter((r) => r.id !== requestId))
        toast.success(action === "ACCEPT" ? t("friendRequestAccepted") : t("friendRequestDeclined"))
        if (action === "ACCEPT") {
          void fetchFriendsData()
        }
      } else {
        toast.error(t("failedRespondRequest"))
      }
    } catch {
      toast.error(t("failedRespondRequest"))
    } finally {
      setFriendActionLoadingIds((prev) => ({ ...prev, [requestId]: false }))
    }
  }

  const handleCancelFriendRequest = async (requestId: string) => {
    setFriendActionLoadingIds((prev) => ({ ...prev, [requestId]: true }))
    try {
      const res = await elysia.eleuthia.friends.requests({ requestId }).delete()
      if (!res.error) {
        setOutgoingRequests((prev) => prev.filter((r) => r.id !== requestId))
        toast.success(t("friendRequestCancelled"))
      } else {
        toast.error(t("failedCancelRequest"))
      }
    } catch {
      toast.error(t("failedCancelRequest"))
    } finally {
      setFriendActionLoadingIds((prev) => ({ ...prev, [requestId]: false }))
    }
  }

  const handleRemoveFriend = async (friend: UserMenuFriendItem) => {
    setFriendActionLoadingIds((prev) => ({ ...prev, [friend.id]: true }))
    try {
      const res = await elysia.eleuthia.friends({ friendId: friend.id }).delete()
      if (!res.error) {
        setFriendsList((prev) => prev.filter((f) => f.id !== friend.id))
        toast.success(t("removedFromFriends", { username: friend.user.username }))
      } else {
        toast.error(t("failedRemoveFriend"))
      }
    } catch {
      toast.error(t("failedRemoveFriend"))
    } finally {
      setFriendActionLoadingIds((prev) => ({ ...prev, [friend.id]: false }))
    }
  }

  const handleUnblockUser = async (blockId: string, targetUsername: string) => {
    setFriendActionLoadingIds((prev) => ({ ...prev, [blockId]: true }))
    try {
      const res = await elysia.eleuthia.friends.block({ blockId }).delete()
      if (!res.error) {
        setBlockedUsers((prev) => prev.filter((b) => b.id !== blockId))
        toast.success(t("unblockedUser", { username: targetUsername }))
      } else {
        toast.error(t("failedUnblockUser"))
      }
    } catch {
      toast.error(t("failedUnblockUser"))
    } finally {
      setFriendActionLoadingIds((prev) => ({ ...prev, [blockId]: false }))
    }
  }

  const handleSendFriendRequest = async (e: React.FormEvent) => {
    e.preventDefault()
    const target = addFriendUsername.trim()
    if (!target || isSendingFriendRequest) return
    setIsSendingFriendRequest(true)
    try {
      const res = await elysia.eleuthia.friends.requests.post({
        targetUsername: target,
        message: addFriendMessage.trim() || undefined,
      })
      if (!res.error && res.data?.success) {
        toast.success(t("friendRequestSent", { username: target }))
        setAddFriendUsername("")
        setAddFriendMessage("")
        void fetchFriendsData()
        setFriendsSubTab("requests")
      } else {
        toast.error((res.error as any)?.value?.error || t("failedSendFriendRequest"))
      }
    } catch {
      toast.error(t("failedSendFriendRequest"))
    } finally {
      setIsSendingFriendRequest(false)
    }
  }

  const formatNotificationTimeAgo = (dateStr: string) => {
    try {
      const time = new Date(dateStr).getTime()
      const diffMs = Date.now() - time
      const mins = Math.floor(diffMs / 60000)
      if (mins < 1) return tNotif("justNow")
      if (mins < 60) return tNotif("minutesAgo", { count: mins })
      const hours = Math.floor(mins / 60)
      if (hours < 24) return tNotif("hoursAgo", { count: hours })
      const days = Math.floor(hours / 24)
      if (days < 7) return tNotif("daysAgo", { count: days })
      return new Date(dateStr).toLocaleDateString()
    } catch {
      return dateStr
    }
  }

  // Notifications Tab Content
  const renderNotifications = (isMobileSheet = false) => (
    <div className={cn("flex flex-col gap-2 rounded-2xl border border-(--border) bg-(--surface)/80 p-3 shadow-xs", isMobileSheet ? "min-h-0" : "min-h-0 flex-1 overflow-hidden")}>
      <div className="flex shrink-0 items-center justify-between gap-2 px-1">
        <div className="flex shrink-0 items-center gap-1.5">
          <IconBell className="size-3.5 text-grey-vibrant" />
          <span className="text-[11px] font-bold tracking-wider text-grey-vibrant uppercase">{tNotif("title")}</span>
          {unreadCount > 0 && (
            <Badge variant="primary" className="h-4 px-1.5 py-0 text-[10px] font-bold">
              {NumberUtils.formatBadge(unreadCount, 2)}
            </Badge>
          )}
        </div>

        {(notifications.length > 0 || filters.search) && (
          <div className="relative flex max-w-[180px] flex-1 items-center">
            <IconSearch className="pointer-events-none absolute start-2 size-3 text-grey-vibrant" />
            <Input
              type="text"
              size="s"
              value={filters.search}
              onChange={(e) => updateFilter("search", e.target.value)}
              placeholder={t("searchNotifications")}
              className="h-7 ps-6 pe-6 text-[11px]"
            />
            {filters.search && (
              <button
                type="button"
                onClick={() => updateFilter("search", "")}
                className="absolute end-1.5 flex size-4 cursor-pointer items-center justify-center text-grey-vibrant hover:text-foreground"
              >
                <IconX className="size-3" />
              </button>
            )}
          </div>
        )}

        <div className="flex shrink-0 items-center gap-1">
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="xs"
              onClick={() => void markAllAsRead()}
              startIcon={<IconChecks className="size-3.5" />}
            >
              {tNotif("markAllRead")}
            </Button>
          )}
          {notifications.length > 0 && (
            <Button
              variant="ghost"
              size="xs"
              iconOnly
              onClick={() => void deleteAllNotifications()}
              aria-label={tNotif("clearAll")}
              title={tNotif("clearAll")}
            >
              <IconTrash className="size-3.5 text-grey-vibrant hover:text-negative-vibrant" />
            </Button>
          )}
        </div>
      </div>

      {remotePlayback && (
        <div className="mb-2 rounded-xl border border-primary/40 bg-(--surface)/80 p-3 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <IconBroadcast className="size-4 shrink-0 text-primary-vibrant" />
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold">{remotePlayback.title}</div>
                <div className="truncate text-[11px] text-grey-vibrant">
                  Playing on {remotePlayback.deviceName}
                  {remotePlayback.subtitle ? ` · ${remotePlayback.subtitle}` : ""}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={dismissRemotePlayback}
              aria-label="Dismiss playback notification"
              className="rounded p-1 text-grey-vibrant hover:bg-(--accent) hover:text-foreground"
            >
              <IconX className="size-3.5" />
            </button>
          </div>

          {/* Interactive Progress Bar + Ends at */}
          {remotePlayback.durationSec > 0 && (
            <div className="mt-2.5 space-y-1">
              <div
                role="slider"
                tabIndex={0}
                aria-label="Remote playback progress"
                aria-valuemin={0}
                aria-valuemax={Math.round(remotePlayback.durationSec)}
                aria-valuenow={Math.round(remotePlayback.positionSec)}
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect()
                  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
                  sendRemoteCommand("seek", ratio * remotePlayback.durationSec)
                }}
                className="group relative h-1.5 w-full cursor-pointer overflow-hidden rounded-full bg-(--accent)"
              >
                <div
                  className="h-full rounded-full bg-primary-vibrant transition-[width] duration-300"
                  style={{
                    width: `${Math.min(100, Math.max(0, (remotePlayback.positionSec / remotePlayback.durationSec) * 100))}%`,
                  }}
                />
              </div>
              <div className="flex items-center justify-between font-mono text-[10px] text-grey-vibrant">
                <span>
                  {formatMediaTime(remotePlayback.positionSec)} / {formatMediaTime(remotePlayback.durationSec)}
                </span>
                <span>
                  Ends at{" "}
                  {new Date(
                    Date.now() + Math.max(0, remotePlayback.durationSec - remotePlayback.positionSec) * 1000
                  ).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                </span>
              </div>
            </div>
          )}

          <div className="mt-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => sendRemoteCommand("seek", Math.max(0, remotePlayback.positionSec - 10))}
                className="rounded p-1 text-grey-vibrant hover:bg-(--accent) hover:text-foreground"
                aria-label="Seek back 10s"
              >
                <IconChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => sendRemoteCommand(remotePlayback.playing ? "pause" : "play")}
                className="inline-flex size-7 items-center justify-center rounded-lg bg-(--accent) text-foreground hover:bg-(--accent)/80"
                aria-label={remotePlayback.playing ? "Pause" : "Play"}
              >
                {remotePlayback.playing ? <IconPlayerPause className="size-3.5" /> : <IconPlayerPlay className="size-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => sendRemoteCommand("seek", remotePlayback.positionSec + 10)}
                className="rounded p-1 text-grey-vibrant hover:bg-(--accent) hover:text-foreground"
                aria-label="Seek forward 10s"
              >
                <IconChevronRight className="size-4" />
              </button>
              {remotePlayback.durationSec <= 0 && (
                <span className="ml-1 font-mono text-[11px] text-grey-vibrant">
                  {formatMediaTime(remotePlayback.positionSec)}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => sendRemoteCommand("volume", remotePlayback.volume > 0 ? 0 : 1)}
                  className="rounded p-1 text-grey-vibrant hover:bg-(--accent) hover:text-foreground"
                  aria-label={remotePlayback.volume > 0 ? "Mute remote" : "Unmute remote"}
                >
                  {remotePlayback.volume <= 0 ? <IconVolumeOff className="size-3.5" /> : <IconVolume className="size-3.5" />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={0.05}
                  value={remotePlayback.volume}
                  onChange={(e) => sendRemoteCommand("volume", Number(e.target.value))}
                  aria-label="Remote volume"
                  className="h-1 w-14 cursor-pointer accent-primary-vibrant"
                />
              </div>

              <Button
                variant="primary"
                size="xs"
                onClick={() => {
                  setMenuOpen(false)
                  playRemoteHere()
                }}
              >
                Play Here
              </Button>
            </div>
          </div>
        </div>
      )}

      {filteredNotifications.length === 0 && !remotePlayback ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-border/60 bg-background/40 py-6 text-center">
          <IconBell className="mb-1.5 size-7 text-grey-vibrant/40" />
          <p className="text-xs font-medium text-grey-vibrant/70">{tNotif("noNotifications")}</p>
        </div>
      ) : filteredNotifications.length === 0 ? null : (
        <div className={cn("rounded-xl border border-(--border) bg-(--surface)/50 p-2 shadow-2xs", isMobileSheet ? "min-h-0" : "flex min-h-0 flex-1 flex-col")}>
          <div className={cn("no-scrollbar space-y-2 pr-0.5", isMobileSheet ? "max-h-[40vh] overflow-y-auto" : "min-h-0 flex-1 overflow-y-auto")}>
          {filteredNotifications.map((item) => {
            const isSubmitting = Boolean(notifSubmittingIds[item.id])
            const isPending = item.actionStatus === "PENDING"

            return (
              <div
                key={item.id}
                className={cn(
                  "group relative rounded-xl border p-2.5 transition-all",
                  item.isRead
                    ? "border-border/50 bg-background/40 hover:border-border"
                    : "border-primary/40 bg-background/80 ring-1 ring-primary/15"
                )}
              >
                <div className="mb-1 flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-1.5">
                    {!item.isRead && <span className="size-1.5 shrink-0 rounded-full bg-primary-vibrant" />}
                    <Badge variant="outline" className="h-4 px-1.5 py-0 text-[10px]">
                      {item.app}
                    </Badge>
                    <span className="truncate font-mono text-[10px] text-grey-vibrant/75">{formatNotificationTimeAgo(item.createdAt)}</span>
                  </div>

                  <div className="flex shrink-0 items-center gap-0.5 opacity-80 transition-opacity group-hover:opacity-100">
                    {!item.isRead && (
                      <Button
                        variant="ghost"
                        size="xs"
                        iconOnly
                        onClick={() => void markAsRead(item.id)}
                        aria-label={tNotif("markAllRead")}
                      >
                        <IconCheck className="size-3.5 text-primary-vibrant" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="xs"
                      iconOnly
                      onClick={() => void deleteNotification(item.id)}
                      aria-label={tNotif("clearAll")}
                    >
                      <IconTrash className="size-3.5 text-grey-vibrant hover:text-negative-vibrant" />
                    </Button>
                  </div>
                </div>

                {item.isDecrypted && item.content ? (
                  <div className="space-y-1.5">
                    <div className="text-xs leading-snug font-semibold text-foreground">{item.content.title}</div>
                    {item.content.body && (
                      <p className="line-clamp-2 text-[11px] leading-relaxed text-grey-vibrant">{item.content.body}</p>
                    )}

                    {item.type === "ACTION_CONFIRM" && isPending && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <Button
                          size="xs"
                          variant={mapNotificationActionVariant(item.content.actionConfirm?.confirmVariant)}
                          disabled={isSubmitting}
                          onClick={async () => {
                            setNotifSubmittingIds((prev) => ({ ...prev, [item.id]: true }))
                            await submitAction(item.id, "CONFIRM")
                          }}
                          startIcon={<IconCheck className="size-3" />}
                        >
                          {item.content.actionConfirm?.confirmLabel || tNotif("confirm")}
                        </Button>
                        <Button
                          size="xs"
                          variant={mapNotificationActionVariant(item.content.actionConfirm?.rejectVariant) ?? "outline"}
                          disabled={isSubmitting}
                          onClick={async () => {
                            setNotifSubmittingIds((prev) => ({ ...prev, [item.id]: true }))
                            await submitAction(item.id, "REJECT")
                          }}
                          startIcon={<IconX className="size-3" />}
                        >
                          {item.content.actionConfirm?.rejectLabel || tNotif("reject")}
                        </Button>
                      </div>
                    )}

                    {item.type === "ACTION_INPUT" && isPending && item.content.actionInputs && (
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault()
                          setNotifSubmittingIds((prev) => ({ ...prev, [item.id]: true }))
                          await submitAction(item.id, "SUBMIT", notifActionInputs[item.id] || {})
                        }}
                        className="space-y-1.5 pt-1"
                      >
                        {item.content.actionInputs.map((inputDef) => (
                          <Input
                            key={inputDef.id}
                            size="s"
                            type={inputDef.type || "text"}
                            placeholder={inputDef.placeholder || inputDef.label}
                            required={inputDef.required}
                            value={notifActionInputs[item.id]?.[inputDef.id] || ""}
                            onChange={(e) => {
                              const val = e.target.value
                              setNotifActionInputs((prev) => ({
                                ...prev,
                                [item.id]: { ...(prev[item.id] || {}), [inputDef.id]: val },
                              }))
                            }}
                          />
                        ))}
                        <Button type="submit" size="xs" disabled={isSubmitting} startIcon={<IconSend className="size-3" />}>
                          {tNotif("submit")}
                        </Button>
                      </form>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2 py-0.5">
                    <span className="flex items-center gap-1.5 text-[11px] text-amber-500">
                      <IconLock className="size-3.5 shrink-0" />
                      <span>{tNotif("postQuantumEncrypted")}</span>
                    </span>
                    <Button variant="outline" size="xs" onClick={() => setUnlockVaultOpen(true)}>
                      Unlock
                    </Button>
                  </div>
                )}
              </div>
            )
          })}
          </div>
        </div>
      )}
    </div>
  )

  // Friends Tab Content
  const renderFriends = (isMobileSheet = false) => (
    <div className={cn("flex flex-col gap-2 rounded-2xl border border-(--border) bg-(--surface)/80 p-3 shadow-xs", isMobileSheet ? "min-h-0" : "min-h-0 flex-1 overflow-hidden")}>
      {/* Friends Section Header */}
      <div className="flex shrink-0 items-center justify-between gap-3 px-1">
        <div className="flex shrink-0 items-center gap-1.5">
          <IconUsers className="size-3.5 text-grey-vibrant" />
          <span className="text-[11px] font-bold tracking-wider text-grey-vibrant uppercase">
            {friendsSubTab === "friends" ? t("friends") : friendsSubTab === "requests" ? t("friendsRequests") : friendsSubTab === "add" ? t("addFriend") : t("friendsBlocked")}
          </span>
        </div>

        {/* Search Input in Friends Header */}
        {friendsSubTab === "friends" && (friendsList.length > 0 || friendsSearchQuery) && (
          <div className="relative flex max-w-[200px] flex-1 items-center">
            <input
              type="text"
              value={friendsSearchQuery}
              onChange={(e) => setFriendsSearchQuery(e.target.value)}
              placeholder={t("searchFriendsPlaceholder")}
              className="h-7 w-full rounded-lg border border-border/50 bg-background/60 px-2.5 pe-6 text-[11px] font-normal text-foreground transition-all placeholder:text-grey-vibrant/60 focus:border-border focus:bg-background focus:ring-1 focus:ring-ring focus:outline-hidden"
            />
            {friendsSearchQuery && (
              <button
                type="button"
                onClick={() => setFriendsSearchQuery("")}
                className="absolute end-1.5 flex size-4 cursor-pointer items-center justify-center text-grey-vibrant hover:text-foreground"
              >
                <IconX className="size-3" />
              </button>
            )}
          </div>
        )}

        {/* Right Actions: View Filter Dropdown + Add Friend Button */}
        <div className="flex shrink-0 items-center gap-1">
          <Dropdown>
            <Tooltip delayDuration={150}>
              <TooltipTrigger>
                <DropdownTrigger
                  variant="ghost"
                  size="xs"
                  iconOnly
                  className={cn(
                    "relative size-7 cursor-pointer rounded-lg border border-border/50 bg-background/50 p-0 text-grey-vibrant transition-all hover:bg-background hover:text-foreground",
                    friendsSubTab !== "friends" && friendsSubTab !== "add" && "border-primary-vibrant/50 text-primary-vibrant"
                  )}
                  aria-label={t("friendsView")}
                >
                  <IconFilter className="size-3.5" />
                  {(incomingRequests.length > 0 || outgoingRequests.length > 0) && (
                    <span className="absolute -end-1 -top-1 flex size-3.5 items-center justify-center rounded-full bg-primary-vibrant text-[8px] font-bold text-primary-vibrant-foreground">
                      {incomingRequests.length + outgoingRequests.length}
                    </span>
                  )}
                </DropdownTrigger>
              </TooltipTrigger>
              <TooltipContent>{t("friendsFilterTooltip")}</TooltipContent>
            </Tooltip>
            <DropdownContent side="bottom" align="end" offset={6} className="z-[80]! min-w-44 rounded-2xl p-1.5">
              {[
                { id: "friends" as const, label: t("friends"), count: friendsList.length, icon: <IconUsers className="size-3.5" /> },
                { id: "requests" as const, label: t("friendsRequests"), count: incomingRequests.length + outgoingRequests.length, icon: <IconUserPlus className="size-3.5" /> },
                { id: "blocked" as const, label: t("friendsBlocked"), count: blockedUsers.length, icon: <IconShieldLock className="size-3.5" /> },
              ].map((opt) => {
                const isCurrent = friendsSubTab === opt.id
                return (
                  <DropdownItem
                    key={opt.id}
                    onClick={() => setFriendsSubTab(opt.id)}
                    className={cn("flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-1.5 text-xs", isCurrent && "font-semibold text-primary-vibrant")}
                  >
                    <span className="flex items-center gap-2">
                      {opt.icon}
                      <span>{opt.label}</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      {opt.count > 0 && <span className="text-[10px] text-grey-vibrant">{opt.count}</span>}
                      {isCurrent && <IconCheck className="size-3.5" />}
                    </span>
                  </DropdownItem>
                )
              })}
            </DropdownContent>
          </Dropdown>

          <Tooltip delayDuration={150}>
            <TooltipTrigger>
              <button
                type="button"
                onClick={() => setFriendsSubTab(friendsSubTab === "add" ? "friends" : "add")}
                className={cn(
                  "flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border/50 bg-background/50 text-grey-vibrant transition-all hover:scale-105 hover:bg-background hover:text-foreground",
                  friendsSubTab === "add" && "border-primary-vibrant/50 text-primary-vibrant"
                )}
                aria-label={t("addFriend")}
              >
                {friendsSubTab === "add" ? <IconX className="size-4" /> : <IconPlus className="size-4" />}
              </button>
            </TooltipTrigger>
            <TooltipContent>{friendsSubTab === "add" ? t("backToFriends") : t("addFriend")}</TooltipContent>
          </Tooltip>
        </div>
      </div>

      {/* Body */}
      {friendsSubTab === "friends" && (
        friendsLoading && friendsList.length === 0 ? (
          <div className={cn("rounded-xl border border-(--border) bg-(--surface)/50 p-2 shadow-2xs", isMobileSheet ? "min-h-0" : "flex min-h-0 flex-1 flex-col")}>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-12 animate-pulse rounded-xl border border-border/40 bg-background/40" />
              ))}
            </div>
          </div>
        ) : filteredFriendsList.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-border/60 bg-background/40 py-6 text-center">
            <IconUsers className="mb-1.5 size-7 text-grey-vibrant/40" />
            <p className="text-xs font-medium text-grey-vibrant/70">
              {friendsSearchQuery ? t("noFriendsMatch") : t("noFriendsYet")}
            </p>
            <Button
              variant="outline"
              size="xs"
              onClick={() => setFriendsSubTab("add")}
              startIcon={<IconUserPlus className="size-3.5" />}
              className="mt-2"
            >
              {t("addFriends")}
            </Button>
          </div>
        ) : (
          <div className={cn("rounded-xl border border-(--border) bg-(--surface)/50 p-2 shadow-2xs", isMobileSheet ? "min-h-0" : "flex min-h-0 flex-1 flex-col")}>
            <div className={cn("no-scrollbar grid grid-cols-1 content-start gap-1.5 pr-0.5 sm:grid-cols-2", isMobileSheet ? "max-h-[40vh] overflow-y-auto" : "min-h-0 flex-1 overflow-y-auto")}>
              {filteredFriendsList.map((f) => {
                const profile = getProfileCustomization(f.user.customization)
                const nameToShow = f.nickname || profile.displayName || f.user.username
                const effectClasses = getDisplayNameEffectClasses(profile.displayNameStyle?.effect)
                const customStyle = getDisplayNameStyleCss(profile.displayNameStyle || undefined)
                const isBusy = Boolean(friendActionLoadingIds[f.id])

                return (
                  <div
                    key={f.id}
                    className="group flex items-center justify-between gap-2 rounded-xl border border-border/60 bg-background/50 px-2.5 py-2 transition-colors hover:bg-accent/60"
                  >
                    <Link
                      href={`/eleuthia/users/${f.friendId}`}
                      onClick={() => setMenuOpen(false)}
                      className="flex min-w-0 flex-1 items-center gap-2.5"
                    >
                      <Avatar className="size-8 shrink-0">
                        {profile.avatarUrl ? <AvatarImage src={profile.avatarUrl} alt={nameToShow} /> : null}
                        <AvatarFallback className="text-xs font-bold uppercase">{nameToShow.charAt(0)}</AvatarFallback>
                        {profile.avatarFrame && profile.avatarFrame !== "none" ? (
                          <AvatarFrame src={profile.avatarFrame} alt={t("avatarFrameAlt")} />
                        ) : null}
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <div className={cn("truncate text-xs font-semibold text-foreground", effectClasses)} style={customStyle}>
                          {nameToShow}
                        </div>
                        <div className="truncate text-[10px] text-grey-vibrant">@{f.user.username}</div>
                      </div>
                    </Link>
                    <Button
                      variant="ghost"
                      size="xs"
                      iconOnly
                      disabled={isBusy}
                      onClick={() => void handleRemoveFriend(f)}
                      aria-label={t("removeFriend")}
                      className="opacity-0 transition-opacity group-hover:opacity-100"
                    >
                      <IconTrash className="size-3.5 text-grey-vibrant hover:text-negative-vibrant" />
                    </Button>
                  </div>
                )
              })}
            </div>
          </div>
        )
      )}

      {friendsSubTab === "requests" && (
        incomingRequests.length === 0 && outgoingRequests.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-border/60 bg-background/40 py-6 text-center">
            <IconUserPlus className="mb-1.5 size-7 text-grey-vibrant/40" />
            <p className="text-xs font-medium text-grey-vibrant/70">{t("noPendingRequests")}</p>
          </div>
        ) : (
          <div className={cn("rounded-xl border border-(--border) bg-(--surface)/50 p-2 shadow-2xs", isMobileSheet ? "min-h-0" : "flex min-h-0 flex-1 flex-col")}>
            <div className={cn("no-scrollbar space-y-2 pr-0.5", isMobileSheet ? "max-h-[40vh] overflow-y-auto" : "min-h-0 flex-1 overflow-y-auto")}>
              {incomingRequests.map((req) => {
                const profile = getProfileCustomization(req.sender.customization)
                const nameToShow = profile.displayName || req.sender.username
                const isBusy = Boolean(friendActionLoadingIds[req.id])
                return (
                  <div
                    key={req.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary-vibrant/5 px-2.5 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <Avatar className="size-7 shrink-0">
                        {profile.avatarUrl ? <AvatarImage src={profile.avatarUrl} alt={nameToShow} /> : null}
                        <AvatarFallback className="text-[10px] font-bold uppercase">{nameToShow.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-foreground">{nameToShow}</div>
                        <div className="truncate text-[10px] text-grey-vibrant">@{req.sender.username}</div>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Button size="xs" iconOnly disabled={isBusy} onClick={() => void handleRespondFriendRequest(req.id, "ACCEPT")} aria-label={t("accept")}>
                        <IconCheck className="size-3.5" />
                      </Button>
                      <Button size="xs" variant="outline" iconOnly disabled={isBusy} onClick={() => void handleRespondFriendRequest(req.id, "DECLINE")} aria-label={t("decline")}>
                        <IconX className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                )
              })}

              {outgoingRequests.map((req) => {
                const profile = getProfileCustomization(req.receiver.customization)
                const nameToShow = profile.displayName || req.receiver.username
                const isBusy = Boolean(friendActionLoadingIds[req.id])
                return (
                  <div
                    key={req.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-border/50 bg-background/40 px-2.5 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <Avatar className="size-7 shrink-0">
                        {profile.avatarUrl ? <AvatarImage src={profile.avatarUrl} alt={nameToShow} /> : null}
                        <AvatarFallback className="text-[10px] font-bold uppercase">{nameToShow.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-foreground">{nameToShow}</div>
                        <div className="truncate text-[10px] text-grey-vibrant">{t("sentToUser", { username: req.receiver.username })}</div>
                      </div>
                    </div>
                    <Button size="xs" variant="outline" disabled={isBusy} onClick={() => void handleCancelFriendRequest(req.id)}>
                      {tApp("cancel")}
                    </Button>
                  </div>
                )
              })}
            </div>
          </div>
        )
      )}

      {friendsSubTab === "add" && (
        <div className={cn("rounded-xl border border-(--border) bg-(--surface)/50 p-2 shadow-2xs", isMobileSheet ? "min-h-0" : "flex min-h-0 flex-1 flex-col")}>
          <form onSubmit={handleSendFriendRequest} className="space-y-2.5 p-1">
            <Input
              size="s"
              value={addFriendUsername}
              onChange={(e) => setAddFriendUsername(e.target.value)}
              placeholder={t("usernamePlaceholder")}
              required
            />
            <Input
              size="s"
              value={addFriendMessage}
              onChange={(e) => setAddFriendMessage(e.target.value)}
              placeholder={t("optionalMessagePlaceholder")}
            />
            <div className="flex justify-end">
              <Button type="submit" size="xs" disabled={isSendingFriendRequest || !addFriendUsername.trim()} startIcon={<IconSend className="size-3.5" />}>
                {t("sendRequest")}
              </Button>
            </div>
          </form>
        </div>
      )}

      {friendsSubTab === "blocked" && (
        blockedUsers.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-border/60 bg-background/40 py-6 text-center">
            <IconShieldLock className="mb-1.5 size-7 text-grey-vibrant/40" />
            <p className="text-xs font-medium text-grey-vibrant/70">{t("noBlockedUsers")}</p>
          </div>
        ) : (
          <div className={cn("rounded-xl border border-(--border) bg-(--surface)/50 p-2 shadow-2xs", isMobileSheet ? "min-h-0" : "flex min-h-0 flex-1 flex-col")}>
            <div className={cn("no-scrollbar space-y-1.5 pr-0.5", isMobileSheet ? "max-h-[40vh] overflow-y-auto" : "min-h-0 flex-1 overflow-y-auto")}>
              {blockedUsers.map((b) => {
                const profile = getProfileCustomization(b.blocked.customization)
                const nameToShow = profile.displayName || b.blocked.username
                const isBusy = Boolean(friendActionLoadingIds[b.id])
                return (
                  <div
                    key={b.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-border/50 bg-background/40 px-2.5 py-2"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-foreground">{nameToShow}</div>
                      <div className="truncate text-[10px] text-grey-vibrant">@{b.blocked.username}</div>
                    </div>
                    <Button size="xs" variant="outline" disabled={isBusy} onClick={() => void handleUnblockUser(b.id, b.blocked.username)}>
                      Unblock
                    </Button>
                  </div>
                )
              })}
            </div>
          </div>
        )
      )}
    </div>
  )

  const renderTabPanels = (isMobileSheet = false) => (
    <>
      <TabsContent value="bookmarks" className={cn("mt-0 flex flex-col", isMobileSheet ? "min-h-0" : "min-h-0 flex-1 overflow-hidden")}>
        {renderBookmarks(isMobileSheet)}
      </TabsContent>

      <TabsContent value="notifications" className={cn("mt-0 flex flex-col", isMobileSheet ? "min-h-0" : "min-h-0 flex-1 overflow-hidden")}>
        {renderNotifications(isMobileSheet)}
      </TabsContent>

      <TabsContent value="friends" className={cn("mt-0 flex flex-col", isMobileSheet ? "min-h-0" : "min-h-0 flex-1 overflow-hidden")}>
        {renderFriends(isMobileSheet)}
      </TabsContent>
    </>
  )

  const renderModals = () => (
    <>
      <UnlockVaultDialog open={unlockVaultOpen} onOpenChange={setUnlockVaultOpen} />

      {settingsOpen && <IrisSettingsModal open={settingsOpen} onOpenChange={setSettingsOpen} defaultCategory={settingsDefaultCategory} />}
    </>
  )

  if (isMobile) {
    return (
      <>
        {/* Closed Menu Button Trigger on Mobile */}
        <Button
          variant="ghost"
          onClick={() => setMenuOpen(true)}
          className={cn(
            triggerVariant === "avatar" || triggerVariant === "responsive"
              ? "size-9 cursor-pointer overflow-hidden rounded-full border-0 bg-transparent p-0 hover:bg-transparent focus-visible:ring-0"
              : "h-12 w-full cursor-pointer overflow-hidden border-0 bg-transparent p-0 hover:bg-transparent focus-visible:ring-0",
            className
          )}
        >
          <IrisSidebarUserCard
            nameplateUrl={user?.nameplateUrl || user?.sidebarCardBackgroundUrl}
            avatarUrl={user?.avatarUrl}
            avatarFrame={user?.avatarFrame}
            displayName={displayName}
            displayNameStyle={user?.displayNameStyle}
            statusText={user?.statusText}
            username={username}
            email={userEmail}
            unreadCount={unreadCount}
            showChevrons={!(triggerVariant === "avatar" || triggerVariant === "responsive")}
            avatarOnly={triggerVariant === "avatar" || triggerVariant === "responsive"}
            className={triggerVariant === "avatar" || triggerVariant === "responsive" ? "size-9 p-0" : "h-full w-full border-0 hover:bg-(--surface) data-[state=open]:bg-(--surface)"}
          />
        </Button>

        {/* Mobile Sheet: 1. Tabs, 2. Toolbar, 3. User card */}
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetContent
            side="bottom"
            showCloseButton={false}
            effect="frost"
            className="z-[70] flex max-h-[65vh] flex-col overflow-hidden rounded-t-[2rem] border-t border-border/80 p-0 shadow-2xl md:hidden"
          >
            {/* Top Grab Handle */}
            <div className="flex shrink-0 justify-center pt-3 pb-2">
              <div className="h-1.5 w-10 rounded-full bg-accent-foreground/30" />
            </div>

            <SheetHeader className="sr-only">
              <SheetTitle>{t("title") || "Navigation & Profile Menu"}</SheetTitle>
            </SheetHeader>

            {/* Scrollable Content */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="no-scrollbar min-h-0 flex-1 gap-3 overflow-y-auto px-4 py-2">
              {/* 1. Active Tab Content */}
              {renderTabPanels(true)}

              {/* 2. Toolbar (Tabs + Preferences + Settings + Logout) */}
              {renderToolbar(false)}

              {/* 3. User card */}
              <div className="w-full">{renderUserCard(false)}</div>
            </Tabs>
          </SheetContent>
        </Sheet>

        {/* Modals triggered from User Menu */}
        {renderModals()}
      </>
    )
  }

  const popoverSide = isTop ? "bottom" : isBottom ? "top" : isRight ? "left" : "right"

  return (
    <>
      <Popover open={menuOpen} onOpenChange={setMenuOpen}>
        <PopoverTrigger
          variant="ghost"
          className={cn(
            triggerVariant === "avatar"
              ? "size-9 cursor-pointer overflow-hidden rounded-full border-0 bg-transparent p-0 hover:bg-transparent focus-visible:ring-0 sm:size-10"
              : "h-12 w-full cursor-pointer overflow-hidden border-0 bg-transparent p-0 hover:bg-transparent focus-visible:ring-0",
            className
          )}
        >
          <IrisSidebarUserCard
            nameplateUrl={user?.nameplateUrl || user?.sidebarCardBackgroundUrl}
            avatarUrl={user?.avatarUrl}
            avatarFrame={user?.avatarFrame}
            displayName={displayName}
            displayNameStyle={user?.displayNameStyle}
            statusText={user?.statusText}
            username={username}
            email={userEmail}
            unreadCount={unreadCount}
            showChevrons={triggerVariant !== "avatar"}
            avatarOnly={triggerVariant === "avatar"}
            className={triggerVariant === "avatar" ? "size-9 p-0 sm:size-10" : "h-full w-full border-0 hover:bg-(--surface) data-[state=open]:bg-(--surface)"}
          />
        </PopoverTrigger>

        {/* Large Flyout Popover containing Quick Actions and Tabs on Desktop */}
        <PopoverContent
          side={popoverSide}
          align="end"
          offset={8}
          style={{
            width: "min(540px, calc(100vw - 32px))",
            maxWidth: "calc(100vw - 32px)",
            height: "min(475px, calc(100vh - 32px))",
            maxHeight: "calc(100vh - 32px)",
          }}
          className="z-[70]! hidden h-[475px]! max-h-[calc(100vh-32px)]! w-[540px]! max-w-[calc(100vw-32px)]! flex-col gap-2.5 overflow-hidden rounded-3xl p-3 shadow-2xl md:flex"
        >
          <Tabs value={activeTab} onValueChange={setActiveTab} className="min-h-0 flex-1 gap-2.5 overflow-hidden">
            {/* Desktop Top Bar: User Card on Left + Icon-only Tabs & Toolbar on Right */}
            <div className="flex shrink-0 items-center justify-between gap-2 rounded-2xl border border-(--border) bg-(--surface)/80 px-3 py-2 shadow-xs">
              <div className="flex min-w-0 flex-1 items-center gap-1.5">
                {renderUserCard(true)}
              </div>
              {renderToolbar(true)}
            </div>

            {/* Active Tab Panel (Bookmarks, Notifications, Friends) */}
            {renderTabPanels(false)}
          </Tabs>
        </PopoverContent>
      </Popover>

      {/* Modals triggered from User Menu */}
      {renderModals()}
    </>
  )
}

/**
 * Programmatically opens the IRIS Settings modal focused on a designated category.
 */
export function openSettingsModal(category: IrisSettingsCategory = "profile") {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("iris-open-settings", { detail: { category } }))
  }
}
