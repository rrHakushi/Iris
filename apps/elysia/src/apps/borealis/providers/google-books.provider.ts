import { BOREALIS_LIMITS, BOREALIS_PROVIDERS, TIME } from "../constants"
import { HTTP_STATUS } from "../../../constants"
import { LogFactory } from "@NamelessLiberty/logger"
import { BaseMediaProvider } from "../_shared/base-provider"

const logger = new LogFactory("Borealis:Provider:GoogleBooks")

export interface GoogleBookPayload {
  id: string
  volumeInfo: {
    title: string
    subtitle?: string
    authors?: string[]
    publisher?: string
    publishedDate?: string
    description?: string
    pageCount?: number
    categories?: string[]
    averageRating?: number
    imageLinks?: {
      thumbnail?: string
      smallThumbnail?: string
      large?: string
      medium?: string
    }
  }
}

export class GoogleBooksProvider extends BaseMediaProvider {
  constructor() {
    super("GoogleBooks")
  }
  private readonly baseUrl = "https://www.googleapis.com/books/v1/volumes"
  private lastRequestTime = 0
  private readonly minDelayMs = BOREALIS_PROVIDERS.GOOGLE_BOOKS_DELAY_MS // 2 req/s

  private getApiKey(): string {
    const key = Bun.env.GOOGLE_BOOKS_API_KEY
    if (!key) {
      throw new Error(
        "[GoogleBooksProvider] Missing required environment variable: GOOGLE_BOOKS_API_KEY"
      )
    }
    return key
  }

  private async waitForRateLimit(): Promise<void> {
    const now = Date.now()
    const elapsed = now - this.lastRequestTime
    if (elapsed < this.minDelayMs) {
      await new Promise((r) => setTimeout(r, this.minDelayMs - elapsed))
    }
    this.lastRequestTime = Date.now()
  }

  /**
   * Searches Google Books by title/query.
   */
  async searchBooks(
    query: string,
    limit: number = BOREALIS_LIMITS.PROVIDER_SEARCH_DEFAULT
  ): Promise<GoogleBookPayload[]> {
    const clean = query.trim()
    if (!clean) return []

    await this.waitForRateLimit()
    const apiKey = this.getApiKey()
    const maxResults = Math.min(
      Math.max(limit, 1),
      BOREALIS_PROVIDERS.GOOGLE_BOOKS_MAX_RESULTS
    )
    const url = `${this.baseUrl}?q=${encodeURIComponent(clean)}&maxResults=${maxResults}${apiKey ? `&key=${apiKey}` : ""}`

    try {
      const res = await fetch(url, { headers: { Accept: "application/json" } })

      if (res.status === HTTP_STATUS.TOO_MANY_REQUESTS) {
        const retryAfter =
          Number(res.headers.get("Retry-After")) ||
          BOREALIS_PROVIDERS.DEFAULT_RETRY_AFTER_SECONDS
        logger.warn(`Google Books HTTP 429. Backing off for ${retryAfter}s...`)
        await new Promise((r) => setTimeout(r, retryAfter * TIME.MS_PER_SECOND))
        return this.searchBooks(query, limit)
      }

      if (!res.ok) return []

      const searchJson = (await res.json()) as { items?: GoogleBookPayload[] }
      if (!searchJson.items || !Array.isArray(searchJson.items)) return []

      return searchJson.items.filter((b) => Boolean(b && b.id))
    } catch (err) {
      logger.error(
        `searchBooks failed: ${err instanceof Error ? err.message : String(err)}`
      )
      return []
    }
  }

  /**
   * Fetches book details by Google Books volume ID.
   */
  async fetchBook(volumeId: string): Promise<GoogleBookPayload | null> {
    await this.waitForRateLimit()
    const apiKey = this.getApiKey()
    const url = `${this.baseUrl}/${encodeURIComponent(volumeId)}${apiKey ? `?key=${apiKey}` : ""}`

    try {
      const res = await fetch(url, { headers: { Accept: "application/json" } })
      if (!res.ok) return null
      return (await res.json()) as GoogleBookPayload
    } catch (err) {
      logger.error(
        `fetchBook failed: ${err instanceof Error ? err.message : String(err)}`
      )
      return null
    }
  }
}
