import {
  TIME,
  ELEUTHIA_API_KEY,
  ELEUTHIA_LIMITS,
  PAGINATION,
} from "../constants"
import { randomBytes } from "node:crypto"
import { prisma, countOf, toDate } from "@NamelessLiberty/db"
import { BaseService } from "../../../core/base/base.serv"
import { hashApiKey, signApiKeyJwt } from "../../../core/utils/auth-crypto"
import { invalidateApiKeyCache } from "../../../core/plugins/session"
import { BadRequest, NotFound } from "../../../core/errors/http-errors"
import type { EleuthiaApiKeysModel } from "./apikeys.model"

function serializeApiKey(k: {
  id: string
  name: string
  prefix: string
  createdAt: Parameters<typeof toDate>[0]
  updatedAt: Parameters<typeof toDate>[0]
  lastUsedAt: Parameters<typeof toDate>[0] | null
  expiresAt: Parameters<typeof toDate>[0] | null
}) {
  return {
    id: k.id,
    name: k.name,
    prefix: k.prefix,
    createdAt: toDate(k.createdAt).toISOString(),
    updatedAt: toDate(k.updatedAt).toISOString(),
    lastUsedAt: k.lastUsedAt ? toDate(k.lastUsedAt).toISOString() : null,
    expiresAt: k.expiresAt ? toDate(k.expiresAt).toISOString() : null,
  }
}

export abstract class EleuthiaApiKeysServ extends BaseService {
  /**
   * List API keys for the authenticated user with pagination (10 per page default).
   */
  static async listKeys(
    userId: string,
    query: { page?: number; limit?: number } = {}
  ) {
    const page = Math.max(1, Number(query.page) || 1)
    const limit = Math.max(
      1,
      Math.min(
        PAGINATION.MAX_LIMIT,
        Number(query.limit) || ELEUTHIA_LIMITS.MIN_LIST_LIMIT
      )
    )
    const skip = (page - 1) * limit

    const [total, keys] = await Promise.all([
      countOf(prisma.orm.public.ApiKey.where({ userId })),
      prisma.orm.public.ApiKey.where({ userId })
        .orderBy((k) => k.createdAt.desc())
        .offset(skip)
        .limit(limit)
        .all(),
    ])

    return {
      success: true,
      total,
      page,
      limit,
      apiKeys: keys.map(serializeApiKey),
    }
  }

  /**
   * Create a new JWT-signed API key for the user.
   * Stores SHA-256 hash & prefix in PostgreSQL and returns the signed JWT once.
   */
  static async createKey(
    userId: string,
    body: EleuthiaApiKeysModel["createBody"]
  ) {
    const rawName = (body.name || "").trim()
    if (!rawName) {
      throw new BadRequest(
        "API key name cannot be empty or contain only whitespace."
      )
    }

    const user = await prisma.orm.public.User.select(
      "id",
      "username",
      "email",
      "permissions"
    ).first({ id: userId })

    if (!user) {
      throw new NotFound(`User account '${userId}' was not found.`)
    }

    let expiresAt: Date | null = null
    if (typeof body.expirationDays === "number" && body.expirationDays > 0) {
      expiresAt = new Date(Date.now() + body.expirationDays * TIME.MS_PER_DAY)
    }

    const placeholderHash = randomBytes(ELEUTHIA_API_KEY.SECRET_BYTES).toString(
      "hex"
    )
    const created = await prisma.orm.public.ApiKey.create({
      userId,
      name: rawName.slice(0, ELEUTHIA_API_KEY.KEY_LENGTH),
      prefix: "iris-jwt",
      hash: placeholderHash,
      expiresAt,
    })

    const rawKey = await signApiKeyJwt({
      keyId: created.id,
      id: user.id,
      username: user.username.trim(),
      email: user.email,
      permissions: [...user.permissions],
      expiresAt,
    })
    const prefix = rawKey.slice(0, ELEUTHIA_API_KEY.PREFIX_LENGTH)
    const hash = hashApiKey(rawKey)

    const updated = await prisma.orm.public.ApiKey.where({
      id: created.id,
    }).update({ prefix, hash })

    return {
      success: true,
      rawKey,
      apiKey: serializeApiKey(updated ?? { ...created, prefix, hash }),
    }
  }

  /**
   * Update display name of an existing API key.
   */
  static async updateKey(
    userId: string,
    keyId: string,
    body: EleuthiaApiKeysModel["updateBody"]
  ) {
    const rawName = (body.name || "").trim()
    if (!rawName) {
      throw new BadRequest(
        "API key name cannot be empty or contain only whitespace."
      )
    }

    const existing = await prisma.orm.public.ApiKey.where({
      id: keyId,
      userId,
    }).first()

    if (!existing) {
      throw new NotFound(`API key with ID '${keyId}' was not found.`)
    }

    const updated = await prisma.orm.public.ApiKey.where({
      id: existing.id,
    }).update({ name: rawName.slice(0, ELEUTHIA_API_KEY.KEY_LENGTH) })

    if (!updated) {
      throw new NotFound(`API key with ID '${keyId}' was not found.`)
    }

    return {
      success: true,
      apiKey: serializeApiKey(updated),
    }
  }

  /**
   * Delete an existing API key.
   */
  static async deleteKey(userId: string, keyId: string) {
    const existing = await prisma.orm.public.ApiKey.where({
      id: keyId,
      userId,
    }).first()

    if (!existing) {
      throw new NotFound(`API key with ID '${keyId}' was not found.`)
    }

    await prisma.orm.public.ApiKey.where({ id: existing.id }).delete()

    await invalidateApiKeyCache(existing.id)

    return {
      success: true,
      message: `API key '${keyId}' was deleted successfully.`,
    }
  }

  /**
   * Regenerate a JWT-signed API key token.
   * Signs a fresh JWT, updates database hash and prefix, clears lastUsedAt, and invalidates cache.
   */
  static async regenerateKey(userId: string, keyId: string) {
    const existing = await prisma.orm.public.ApiKey.where({
      id: keyId,
      userId,
    }).first()

    if (!existing) {
      throw new NotFound(`API key with ID '${keyId}' was not found.`)
    }

    const user = await prisma.orm.public.User.select(
      "id",
      "username",
      "email",
      "permissions"
    ).first({ id: userId })

    if (!user) {
      throw new NotFound(`User account '${userId}' was not found.`)
    }

    const rawKey = await signApiKeyJwt({
      keyId: existing.id,
      id: user.id,
      username: user.username.trim(),
      email: user.email,
      permissions: [...user.permissions],
      expiresAt: existing.expiresAt ? toDate(existing.expiresAt) : null,
    })
    const prefix = rawKey.slice(0, ELEUTHIA_API_KEY.PREFIX_LENGTH)
    const hash = hashApiKey(rawKey)

    const updated = await prisma.orm.public.ApiKey.where({
      id: existing.id,
    }).update({
      hash,
      prefix,
      lastUsedAt: null,
    })

    if (!updated) {
      throw new NotFound(`API key with ID '${keyId}' was not found.`)
    }

    await invalidateApiKeyCache(existing.id)

    return {
      success: true,
      rawKey,
      apiKey: serializeApiKey(updated),
    }
  }
}
