import { randomBytes } from "node:crypto"
import { prisma, toDate } from "@NamelessLiberty/db"
import { CACHE_TTL, ELEUTHIA_QC, TIME } from "../constants"
import { BaseService } from "../../../core/base/base.serv"
import { getCachedData, invalidateCache, setCachedData } from "../../../core/utils/cache"
import { SessionServ } from "../../../core/services/session.serv"
import type { IssuedSessionPair } from "../../../core/services/session.serv"
import { BadRequest } from "../../../core/errors/http-errors"
import type { EleuthiaQcModel } from "./qc.model"
import { getDomainConfig } from "../../../core/utils/domain"

interface QuickConnectSessionData {
  status: "pending" | "approved"
  code: string
  deviceName: string | null
  userId: string | null
  issuedSession?: IssuedSessionPair
}

export abstract class EleuthiaQcServ extends BaseService {
  /**
   * Generate an 8-character human-readable pairing code and 256-bit polling session token.
   */
  static async generateSession(body?: EleuthiaQcModel["generateBody"] | null) {
    const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    const bytes = randomBytes(ELEUTHIA_QC.CODE_LENGTH)
    let rawCode = ""
    for (let i = 0; i < ELEUTHIA_QC.CODE_LENGTH; i++) {
      rawCode += CHARS[bytes[i]! % CHARS.length]
    }
    const code = `${rawCode.slice(0, ELEUTHIA_QC.CODE_HALF_LENGTH)}-${rawCode.slice(ELEUTHIA_QC.CODE_HALF_LENGTH, ELEUTHIA_QC.CODE_LENGTH)}`

    const sessionToken = randomBytes(ELEUTHIA_QC.SESSION_TOKEN_BYTES).toString("hex")

    const baseUrl = getDomainConfig().url
    const qrPayload = `${baseUrl.replace(/\/$/, "")}/qc?code=${code}`

    const sessionData: QuickConnectSessionData = {
      status: "pending",
      code,
      deviceName: body?.deviceName?.trim() || null,
      userId: null,
    }

    await Promise.all([
      setCachedData(`eleuthia:auth:quickconnect:code:${code}`, sessionToken, CACHE_TTL.FIVE_MINUTES_SECONDS),
      setCachedData(`eleuthia:auth:quickconnect:session:${sessionToken}`, sessionData, CACHE_TTL.FIVE_MINUTES_SECONDS),
    ])

    return {
      code,
      sessionToken,
      qrPayload,
      expiresIn: 300,
    }
  }

  /**
   * Approve a device pairing session using an authenticated user session.
   */
  static async approveSession(userId: string, body: EleuthiaQcModel["approveBody"]) {
    const raw = (body.code || "").trim().toUpperCase()
    const cleanNoDash = raw.replaceAll("-", "")
    const formattedCode = cleanNoDash.length === ELEUTHIA_QC.CODE_LENGTH ? `${cleanNoDash.slice(0, ELEUTHIA_QC.CODE_HALF_LENGTH)}-${cleanNoDash.slice(ELEUTHIA_QC.CODE_HALF_LENGTH, ELEUTHIA_QC.CODE_LENGTH)}` : raw

    const sessionToken = (await getCachedData<string>(`eleuthia:auth:quickconnect:code:${formattedCode}`)) || (await getCachedData<string>(`eleuthia:auth:quickconnect:code:${raw}`))

    if (!sessionToken) {
      throw new BadRequest("Invalid or expired device pairing code.")
    }

    const sessionData = await getCachedData<QuickConnectSessionData>(`eleuthia:auth:quickconnect:session:${sessionToken}`)

    if (!sessionData) {
      throw new BadRequest("Device pairing session expired.")
    }

    await setCachedData(
      `eleuthia:auth:quickconnect:session:${sessionToken}`,
      {
        ...sessionData,
        status: "approved",
        userId,
      },
      CACHE_TTL.FIVE_MINUTES_SECONDS
    )

    await invalidateCache([`eleuthia:auth:quickconnect:code:${formattedCode}`, `eleuthia:auth:quickconnect:code:${raw}`])

    return {
      success: true,
      message: "Device approved successfully",
    }
  }

  /**
   * Poll quick connect pairing session status and retrieve opaque session + refresh tokens once approved.
   */
  static async checkStatus(sessionToken: string, request?: Request) {
    const sessionData = await getCachedData<QuickConnectSessionData>(`eleuthia:auth:quickconnect:session:${sessionToken}`)

    if (!sessionData) {
      return {
        status: "expired" as const,
        user: null,
        token: null,
        refreshToken: null,
        accessExpiresAt: null,
        sessionId: null,
      }
    }

    if (sessionData.status === "pending" || !sessionData.userId) {
      return {
        status: "pending" as const,
        user: null,
        token: null,
        refreshToken: null,
        accessExpiresAt: null,
        sessionId: null,
      }
    }

    const user = await prisma.orm.public.User.where({
      id: sessionData.userId,
    }).first()

    if (!user) {
      await invalidateCache(`eleuthia:auth:quickconnect:session:${sessionToken}`)
      return {
        status: "expired" as const,
        user: null,
        token: null,
        refreshToken: null,
        accessExpiresAt: null,
        sessionId: null,
      }
    }

    // Create DB session once on first approved poll and cache it for 30s for idempotent polling
    const issued =
      sessionData.issuedSession ??
      (await SessionServ.createSession({
        userId: user.id,
        request: request ?? new Request("http://localhost"),
        authMethod: "quickconnect",
        deviceName: sessionData.deviceName,
      }))

    await setCachedData(`eleuthia:auth:quickconnect:session:${sessionToken}`, { ...sessionData, issuedSession: issued }, CACHE_TTL.SESSION_USER_SECONDS)

    const passwordChangedDate = user.passwordChangedAt ? toDate(user.passwordChangedAt) : null

    return {
      status: "approved" as const,
      user: {
        id: user.id,
        username: user.username.trim(),
        email: user.email,
        passwordChangedAt: passwordChangedDate ? Math.floor(passwordChangedDate.getTime() / TIME.MS_PER_SECOND) : null,
      },
      token: issued.accessToken,
      refreshToken: issued.refreshToken,
      accessExpiresAt: issued.accessExpiresAt,
      sessionId: issued.sessionId,
    }
  }
}
