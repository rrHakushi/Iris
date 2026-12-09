import { ELEUTHIA_API_KEY, ELEUTHIA_LIMITS, PAGINATION } from "../constants"
import { TOKEN_PREFIX } from "../../../constants"
import { prisma, countOf, toDate } from "@NamelessLiberty/db"
import { BaseService } from "../../../core/base/base.serv"
import { generateOpaqueToken, sha256Hex } from "../../../core/utils/auth-crypto"
import { invalidateApiKeyCache } from "../../../core/plugins/session"
import { BadRequest, NotFound } from "../../../core/errors/http-errors"
import type { EleuthiaApiKeysModel } from "./apikeys.model"

function serializeApiKey(k: { id: string; name: string; prefix: string; createdAt: Parameters<typeof toDate>[0]; updatedAt: Parameters<typeof toDate>[0]; lastUsedAt: Parameters<typeof toDate>[0] | null }) {
  return {
    id: k.id,
    name: k.name,
    prefix: k.prefix,
    createdAt: toDate(k.createdAt).toISOString(),
    updatedAt: toDate(k.updatedAt).toISOString(),
    lastUsedAt: k.lastUsedAt ? toDate(k.lastUsedAt).toISOString() : null,
  }
}

export abstract class EleuthiaApiKeysServ extends BaseService {
  /**
   * List API keys for the authenticated user with pagination (10 per page default).
   */
  static async listKeys(userId: string, query: { page?: number; limit?: number } = {}) {
    const page = Math.max(1, Number(query.page) || 1)
    const limit = Math.max(1, Math.min(PAGINATION.MAX_LIMIT, Number(query.limit) || ELEUTHIA_LIMITS.MIN_LIST_LIMIT))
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
   * Create a new opaque infinite-duration API key (`eleuthia_key_*`) for the user.
   * Stores SHA-256 hash & prefix in PostgreSQL and returns the raw key once.
   */
  static async createKey(userId: string, body: EleuthiaApiKeysModel["createBody"]) {
    const rawName = (body.name || "").trim()
    if (!rawName) {
      throw new BadRequest("API key name cannot be empty or contain only whitespace.")
    }

    const user = await prisma.orm.public.User.select("id").first({ id: userId })
    if (!user) {
      throw new NotFound(`User account '${userId}' was not found.`)
    }

    const rawKey = generateOpaqueToken(TOKEN_PREFIX.API_KEY, ELEUTHIA_API_KEY.SECRET_BYTES)
    const prefix = rawKey.slice(0, ELEUTHIA_API_KEY.PREFIX_LENGTH)
    const hash = sha256Hex(rawKey)

    const created = await prisma.orm.public.ApiKey.create({
      userId,
      name: rawName.slice(0, ELEUTHIA_API_KEY.KEY_LENGTH),
      prefix,
      hash,
    })

    return {
      success: true,
      rawKey,
      apiKey: serializeApiKey(created),
    }
  }

  /**
   * Update display name of an existing API key.
   */
  static async updateKey(userId: string, keyId: string, body: EleuthiaApiKeysModel["updateBody"]) {
    const rawName = (body.name || "").trim()
    if (!rawName) {
      throw new BadRequest("API key name cannot be empty or contain only whitespace.")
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
   * Delete an existing API key and evict its hash from Redis.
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
    await invalidateApiKeyCache(existing.hash)

    return {
      success: true,
      message: `API key '${keyId}' was deleted successfully.`,
    }
  }

  /**
   * Regenerate an opaque API key token.
   * Updates database hash and prefix, clears lastUsedAt, and invalidates the old hash cache.
   */
  static async regenerateKey(userId: string, keyId: string) {
    const existing = await prisma.orm.public.ApiKey.where({
      id: keyId,
      userId,
    }).first()

    if (!existing) {
      throw new NotFound(`API key with ID '${keyId}' was not found.`)
    }

    const rawKey = generateOpaqueToken(TOKEN_PREFIX.API_KEY, ELEUTHIA_API_KEY.SECRET_BYTES)
    const prefix = rawKey.slice(0, ELEUTHIA_API_KEY.PREFIX_LENGTH)
    const hash = sha256Hex(rawKey)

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

    await invalidateApiKeyCache(existing.hash)

    return {
      success: true,
      rawKey,
      apiKey: serializeApiKey(updated),
    }
  }
}
