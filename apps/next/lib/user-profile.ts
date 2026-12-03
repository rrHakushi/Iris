import { elysia } from "@/lib/elysia"
import {
  getProfileCustomization,
  type UserProfileCustomization,
} from "@NamelessLiberty/shared"

export interface UserProfileData {
  id?: string
  username: string
  profile: UserProfileCustomization
  createdAt?: string
}

const userProfileCache = new Map<string, { data: any; timestamp: number }>()
const userProfileInFlight = new Map<string, Promise<any>>()
const USER_PROFILE_CACHE_TTL = 30 * 1000 // 30 seconds
const USER_PROFILE_CACHE_MAX_ENTRIES = 200

function setCachedUserProfile(cacheKey: string, data: any) {
  if (userProfileCache.has(cacheKey)) {
    userProfileCache.delete(cacheKey)
  } else if (userProfileCache.size >= USER_PROFILE_CACHE_MAX_ENTRIES) {
    const oldestKey = userProfileCache.keys().next().value
    if (oldestKey !== undefined) {
      userProfileCache.delete(oldestKey)
    }
  }
  userProfileCache.set(cacheKey, { data, timestamp: Date.now() })
}

export function invalidateEleuthiaUserCache(userIdOrUsername?: string) {
  if (userIdOrUsername) {
    userProfileCache.delete(userIdOrUsername.trim().toLowerCase())
  } else {
    userProfileCache.clear()
  }
}

/**
 * Fetches user profile customization via Elysia Eden Treaty API (/eleuthia/users/:userId)
 * with in-flight deduplication and 30s cache.
 */
export async function fetchEleuthiaUser(
  userIdOrUsername: string
): Promise<any | null> {
  if (!userIdOrUsername) return null
  const key = userIdOrUsername.trim().toLowerCase()

  const cached = userProfileCache.get(key)
  if (cached && Date.now() - cached.timestamp < USER_PROFILE_CACHE_TTL) {
    return cached.data
  }

  const existing = userProfileInFlight.get(key)
  if (existing) {
    return await existing
  }

  const promise = (async () => {
    try {
      const isUuid =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          userIdOrUsername
        )
      let userData: any = null
      if (isUuid) {
        const res = await elysia.eleuthia
          .users({ userId: userIdOrUsername })
          .get()
        if (!res.error && res.data?.user) {
          userData = res.data.user
        }
      } else {
        const searchRes = await elysia.eleuthia.users.get({
          query: { q: userIdOrUsername, limit: 1 },
        })
        const found = searchRes.data?.users?.find(
          (u) => u.username.toLowerCase() === userIdOrUsername.toLowerCase()
        )
        if (found) {
          const profileRes = await elysia.eleuthia
            .users({ userId: found.id })
            .get()
          if (!profileRes.error && profileRes.data?.user) {
            userData = profileRes.data.user
          }
        }
      }

      if (userData) {
        setCachedUserProfile(key, userData)
        if (userData.id && userData.id.toLowerCase() !== key) {
          setCachedUserProfile(userData.id.toLowerCase(), userData)
        }
        if (userData.username && userData.username.toLowerCase() !== key) {
          setCachedUserProfile(userData.username.toLowerCase(), userData)
        }
      }

      return userData
    } catch (error) {
      console.error(
        `[fetchEleuthiaUser] Failed to fetch profile for ${userIdOrUsername}:`,
        error
      )
      return null
    }
  })().finally(() => {
    userProfileInFlight.delete(key)
  })

  userProfileInFlight.set(key, promise)
  return await promise
}

/**
 * Fetches user profile customization via Elysia Eden Treaty API (/users/:username).
 */
export async function getUserProfile(
  username: string
): Promise<UserProfileData | null> {
  if (!username) return null

  try {
    const userData = await fetchEleuthiaUser(username)
    if (!userData) {
      return null
    }

    const profile = getProfileCustomization(userData.customization)

    return {
      id: userData.id,
      username: userData.username,
      profile,
      createdAt: userData.createdAt,
    }
  } catch (error) {
    console.error(
      `[getUserProfile] Failed to fetch profile for ${username}:`,
      error
    )
    return null
  }
}

/**
 * Resolves an identifier (UUID or username) to a user ID.
 */
export async function resolveUserId(
  identifier: string
): Promise<string | null> {
  if (!identifier) return null
  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      identifier
    )
  if (isUuid) return identifier
  const user = await getUserProfile(identifier)
  return user?.id || null
}
