"use client"

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
  useRef,
} from "react"
import { useSession } from "@/context/session-context"
import { elysia } from "@/lib/elysia"

import {
  getProfileCustomization,
  setProfileCustomization,
  setDockCustomization,
  setBookmarksCustomization,
  setSidebarCustomization,
  type UserProfileCustomization,
  type UserDockCustomization,
  type UserSidebarCustomization,
  type UserBookmark,
  type DisplayNameStyle,
} from "@NamelessLiberty/shared"

export interface FullUser {
  id: string
  username: string
  email: string
  displayName?: string
  displayNameStyle?: DisplayNameStyle
  pronouns?: string
  statusText?: string
  bio?: string
  avatarUrl?: string | null
  bannerUrl?: string | null
  nameplateUrl?: string | null
  sidebarCardBackgroundUrl?: string | null
  avatarFrame?: string | null
  profile?: UserProfileCustomization
  customization?: Record<string, any> | null
  settings?: Record<string, any> | null
  permissions?: number[]
  TOTPEnabled?: boolean
  emailMfaEnabled?: boolean
  publicKey?: string | null
  createdAt?: string
  updatedAt?: string
  [key: string]: any
}

interface UserContextValue {
  user: FullUser | null
  isLoading: boolean
  error: string | null
  refetchUser: () => Promise<FullUser | null>
  updateUser: (data: {
    customization?: Record<string, unknown>
    settings?: Record<string, unknown>
  }) => Promise<FullUser | null>
  updateProfile: (
    patch: Partial<UserProfileCustomization>
  ) => Promise<FullUser | null>
  updateDock: (
    patch: Partial<UserDockCustomization>
  ) => Promise<FullUser | null>
  updateSidebar: (
    patch: Partial<UserSidebarCustomization>
  ) => Promise<FullUser | null>
  updateBookmarks: (bookmarks: UserBookmark[]) => Promise<FullUser | null>
}

const UserContext = createContext<UserContextValue>({
  user: null,
  isLoading: false,
  error: null,
  refetchUser: async () => null,
  updateUser: async () => null,
  updateProfile: async () => null,
  updateDock: async () => null,
  updateSidebar: async () => null,
  updateBookmarks: async () => null,
})

// In-memory cache across route changes
let cachedUser: FullUser | null = null
let inFlightPromise: Promise<FullUser | null> | null = null

function buildFullUser(userData: any): FullUser {
  const profile = getProfileCustomization(userData.customization)
  return {
    ...userData,
    displayName: profile.displayName || userData.username,
    displayNameStyle: profile.displayNameStyle,
    pronouns: profile.pronouns,
    statusText: profile.statusText,
    bio: profile.bio,
    avatarUrl: profile.avatarUrl,
    bannerUrl: profile.bannerUrl,
    nameplateUrl: profile.nameplateUrl,
    sidebarCardBackgroundUrl: profile.nameplateUrl,
    avatarFrame: profile.avatarFrame,
    profile,
  }
}

export function UserProvider({ children }: { children: React.ReactNode }) {
  const { status, rawUser } = useSession()
  const [user, setUser] = useState<FullUser | null>(cachedUser)
  const [isLoading, setIsLoading] = useState<boolean>(
    !cachedUser && status === "authenticated"
  )
  const [error, setError] = useState<string | null>(null)
  const userRef = useRef<FullUser | null>(user)
  userRef.current = user

  const fetchUser = useCallback(
    async (force = false): Promise<FullUser | null> => {
      if (status !== "authenticated") {
        if (status === "unauthenticated") {
          cachedUser = null
          setUser(null)
        }
        setIsLoading(false)
        return null
      }

      if (!force && cachedUser) {
        return cachedUser
      }

      if (inFlightPromise) {
        return inFlightPromise
      }

      setIsLoading(true)
      setError(null)

      inFlightPromise = (async () => {
        try {
          const { data, error: apiError } = await elysia.eleuthia.users.me.get({
            fetch: { credentials: "include" },
          })

          if (apiError || !data?.user) {
            throw new Error(
              (apiError as any)?.value?.message || "Failed to fetch user"
            )
          }

          const fullUser = buildFullUser(data.user)
          cachedUser = fullUser
          setUser(fullUser)
          return fullUser
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : "Error fetching user"
          setError(msg)
          return null
        } finally {
          setIsLoading(false)
          inFlightPromise = null
        }
      })()

      return inFlightPromise
    },
    [status]
  )

  useEffect(() => {
    if (status === "authenticated") {
      if (rawUser) {
        const fullUser = buildFullUser(rawUser)
        cachedUser = fullUser
        setUser(fullUser)
        setIsLoading(false)
      } else if (!cachedUser) {
        fetchUser()
      }
    } else if (status === "unauthenticated") {
      cachedUser = null
      setUser(null)
      setIsLoading(false)
    }
  }, [status, rawUser, fetchUser])

  const updateUser = useCallback(
    async (data: {
      customization?: Record<string, unknown>
      settings?: Record<string, unknown>
    }): Promise<FullUser | null> => {
      try {
        const { data: resData, error: updateErr } = await elysia.eleuthia.users.me.patch(
          data as any,
          {
            fetch: { credentials: "include" },
          }
        )

        if (updateErr || !resData?.user) {
          throw new Error(
            (updateErr as any)?.value?.message || "Failed to update user"
          )
        }

        const updatedFullUser = buildFullUser(resData.user)
        cachedUser = updatedFullUser
        setUser(updatedFullUser)
        return updatedFullUser
      } catch (err: unknown) {
        console.error("Failed to update user:", err)
      }
      return null
    },
    []
  )

  const updateProfile = useCallback(
    async (patch: Partial<UserProfileCustomization>): Promise<FullUser | null> => {
      const updatedCustomization = setProfileCustomization(
        userRef.current?.customization,
        patch
      )
      return updateUser({ customization: updatedCustomization })
    },
    [updateUser]
  )

  const updateDock = useCallback(
    async (patch: Partial<UserDockCustomization>): Promise<FullUser | null> => {
      const updatedCustomization = setDockCustomization(
        userRef.current?.customization,
        patch
      )
      return updateUser({ customization: updatedCustomization })
    },
    [updateUser]
  )

  const updateSidebar = useCallback(
    async (patch: Partial<UserSidebarCustomization>): Promise<FullUser | null> => {
      const updatedCustomization = setSidebarCustomization(
        userRef.current?.customization,
        patch
      )
      return updateUser({ customization: updatedCustomization })
    },
    [updateUser]
  )

  const updateBookmarks = useCallback(
    async (bookmarks: UserBookmark[]): Promise<FullUser | null> => {
      const updatedCustomization = setBookmarksCustomization(
        userRef.current?.customization,
        bookmarks
      )
      return updateUser({ customization: updatedCustomization })
    },
    [updateUser]
  )

  const refetchUser = useCallback(() => fetchUser(true), [fetchUser])

  const contextValue = useMemo(
    () => ({
      user,
      isLoading,
      error,
      refetchUser,
      updateUser,
      updateProfile,
      updateDock,
      updateSidebar,
      updateBookmarks,
    }),
    [
      user,
      isLoading,
      error,
      refetchUser,
      updateUser,
      updateProfile,
      updateDock,
      updateSidebar,
      updateBookmarks,
    ]
  )

  return (
    <UserContext.Provider value={contextValue}>
      {children}
    </UserContext.Provider>
  )
}

export function useUser() {
  const context = useContext(UserContext)
  if (!context) {
    throw new Error("useUser must be used within a UserProvider")
  }
  return context
}
