import { cookies } from "next/headers"

export interface SessionUser {
  id: string
  name?: string | null
  username?: string | null
  email?: string | null
  image?: string | null
  permissions?: number[]
}

export interface Session {
  user: SessionUser
  sessionId?: string | null
}

function getElysiaInternalUrl(): string {
  const url = typeof Bun !== "undefined" ? Bun.env.ELYSIA_URL : process.env.ELYSIA_URL
  if (!url) {
    throw new Error("ELYSIA_URL environment variable is required")
  }
  return url.replace(/\/+$/, "")
}

/**
 * Server-side session verification backed by Elysia's opaque session + Redis cache.
 */
export async function auth(): Promise<Session | null> {
  const cookieStore = await cookies()
  const sessionToken = cookieStore.get("session")?.value

  if (!sessionToken) {
    return null
  }

  try {
    const res = await fetch(`${getElysiaInternalUrl()}/eleuthia/auth/session`, {
      method: "GET",
      headers: {
        Cookie: `session=${sessionToken}`,
        Accept: "application/json",
      },
      cache: "no-store",
    })

    if (!res.ok) {
      return null
    }

    const data = (await res.json()) as {
      authenticated?: boolean
      sessionId?: string | null
      user?: {
        id: string
        username: string
        email?: string | null
        permissions?: number[]
      }
    }

    if (!data.authenticated || !data.user?.id) {
      return null
    }

    return {
      sessionId: data.sessionId ?? null,
      user: {
        id: data.user.id,
        name: data.user.username,
        username: data.user.username,
        email: data.user.email ?? null,
        permissions: Array.isArray(data.user.permissions) ? data.user.permissions : [],
      },
    }
  } catch {
    return null
  }
}

export const getServerSession = auth
