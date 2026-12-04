import { describe, it, expect } from "bun:test"
import {
  deriveUserConnectionKey,
  encryptConnectionData,
  decryptConnectionData,
  isEncryptedFormat,
} from "../crypto/index.js"
import { getConnectionAdapter, getSupportedProviders } from "../registry.js"
import { SearchProxyManager } from "../search/index.js"
import type { ConnectionCredentials } from "../types/index.js"

describe("@NamelessLiberty/connections - Cryptographic Envelope", () => {
  const userId = "user_test_12345"
  const otherUserId = "user_attacker_67890"

  const sampleTokens: ConnectionCredentials = {
    accessToken: "mal_oauth_access_token_secret_xyz123",
    refreshToken: "mal_refresh_token_secret_abc789",
    expiresAt: new Date(Date.now() + 3600000),
    apiKey: "radarr_api_key_32chars_hex",
    hostUrl: "https://radarr.myhomelab.internal",
  }

  it("should derive deterministic 32-byte key for same user", () => {
    const key1 = deriveUserConnectionKey(userId)
    const key2 = deriveUserConnectionKey(userId)
    expect(key1.length).toBe(32)
    expect(key1).toEqual(key2)
  })

  it("should derive different keys for different users", () => {
    const key1 = deriveUserConnectionKey(userId)
    const key2 = deriveUserConnectionKey(otherUserId)
    expect(key1).not.toEqual(key2)
  })

  it("should encrypt and decrypt connection credentials accurately", () => {
    const encrypted = encryptConnectionData(sampleTokens, userId)
    expect(isEncryptedFormat(encrypted)).toBeTruthy()

    const parts = encrypted.split(":")
    expect(parts.length).toBe(3)
    expect(parts[0]!.length).toBe(24) // 12 bytes IV hex
    expect(parts[1]!.length).toBe(32) // 16 bytes AuthTag hex

    const decrypted = decryptConnectionData<ConnectionCredentials>(
      encrypted,
      userId
    )
    expect(decrypted.accessToken).toBe(sampleTokens.accessToken)
    expect(decrypted.refreshToken).toBe(sampleTokens.refreshToken)
    expect(decrypted.apiKey).toBe(sampleTokens.apiKey)
    expect(decrypted.hostUrl).toBe(sampleTokens.hostUrl)
  })

  it("should fail decryption when attempted with another user's key", () => {
    const encrypted = encryptConnectionData(sampleTokens, userId)
    expect(() => {
        decryptConnectionData(encrypted, otherUserId)
      }).toThrow((err: any) => {
        return err !== undefined // GCM authentication tag verification failure
      })
  })

  it("should detect tampered ciphertext and reject decryption", () => {
    const encrypted = encryptConnectionData(sampleTokens, userId)
    const [iv, tag, cipher] = encrypted.split(":")
    // Tamper with last character of ciphertext
    const tamperedCipher =
      cipher!.slice(0, -1) + (cipher!.slice(-1) === "0" ? "1" : "0")
    const tamperedPayload = `${iv}:${tag}:${tamperedCipher}`

    expect(() => {
      decryptConnectionData(tamperedPayload, userId)
    }).toThrow()
  })
})

describe("@NamelessLiberty/connections - Provider Registry", () => {
  it("should register and retrieve all required providers", () => {
    const providers = [
      "ANILIST",
      "MAL",
      "SIMKL",
      "BANGUMI",
      "RIOT_GAMES",
      "RADARR",
      "SONARR",
      "HIKKA",
      "MANGAUPDATES",
      "MANGABAKA",
      "TRAKT",
    ] as const

    for (const provider of providers) {
      const adapter = getConnectionAdapter(provider)
      expect(adapter).toBeTruthy()
      expect(adapter.provider).toBe(provider)
      expect(adapter.capabilities).toBeTruthy()
    }
  })

  it("should list supported providers metadata for UI rendering", () => {
    const list = getSupportedProviders()
    expect(list.length >= 11).toBeTruthy()
    expect(list.some((p) => p.provider === "MAL")).toBeTruthy()
    expect(list.some((p) => p.provider === "RADARR")).toBeTruthy()
    expect(list.some((p) => p.provider === "HIKKA")).toBeTruthy()
    expect(list.some((p) => p.provider === "MANGAUPDATES")).toBeTruthy()
    expect(list.some((p) => p.provider === "MANGABAKA")).toBeTruthy()
    expect(list.some((p) => p.provider === "TRAKT")).toBeTruthy()
  })
})

describe("@NamelessLiberty/connections - Search Proxy", () => {
  it("should ensure tracking providers have search capability enabled", () => {
    const searchProviders = [
      "ANILIST",
      "MAL",
      "SIMKL",
      "BANGUMI",
      "HIKKA",
      "MANGAUPDATES",
      "MANGABAKA",
      "TRAKT",
    ] as const
    for (const prov of searchProviders) {
      const adapter = getConnectionAdapter(prov)
      expect(adapter.capabilities.supportsSearch).toBeTruthy()
      expect(typeof adapter.searchMedia).toBe("function")
    }
  })

  it("should throw error when searching on provider without search capability", async () => {
    await expect(async () => {
        await SearchProxyManager.search("RIOT_GAMES" as any, "Elden Ring")
      }).rejects.toThrow(/does not support media search/)
  })

  it("should support getMediaById on MAL adapter and parse ID patterns correctly", async () => {
    const malAdapter = getConnectionAdapter("MAL") as any
    expect(typeof malAdapter.getMediaById).toBe("function")

    // Test invalid ID returns null
    const invalidResult = await malAdapter.getMediaById("not-an-id")
    expect(invalidResult).toBe(null)

    // Mock fetchJson on adapter to verify endpoint and header generation
    let requestedUrl = ""
    let requestedHeaders: Record<string, string> = {}
    malAdapter.fetchJson = async (url: string, init?: RequestInit) => {
      requestedUrl = url
      requestedHeaders = (init?.headers as Record<string, string>) || {}
      return {
        id: 25623,
        title: "Test Anime Title",
        alternative_titles: { en: "Test English Title" },
        main_picture: { large: "https://cdn.myanimelist.net/large.jpg" },
        media_type: "tv",
        status: "finished_airing",
        num_episodes: 12,
      }
    }

    // 1. Direct id:25623 format
    const resId = await malAdapter.getMediaById("id:25623")
    expect(resId).toBeTruthy()
    expect(resId.id).toBe("25623")
    expect(resId.externalId).toBe("25623")
    expect(resId.provider).toBe("MAL")
    expect(resId.title.userPreferred).toBe("Test Anime Title")
    expect(requestedUrl.includes("/anime/25623")).toBeTruthy()

    // 2. Full MAL URL format with manga type
    const resUrl = await malAdapter.getMediaById(
      "https://myanimelist.net/manga/99999/sample_manga"
    )
    expect(resUrl).toBeTruthy()
    expect(resUrl.id).toBe("25623")
    expect(requestedUrl.includes("/manga/99999")).toBeTruthy()

    // 3. searchMedia with "id:25623" syntax
    const searchById = await malAdapter.searchMedia("id:25623")
    expect(searchById.length).toBe(1)
    expect(searchById[0]?.id).toBe("25623")

    // 4. SearchProxyManager.getById for MAL
    const proxyById = await SearchProxyManager.getById("MAL", "id:25623")
    expect(proxyById).toBeTruthy()
    expect(proxyById?.id).toBe("25623")
  })
})
