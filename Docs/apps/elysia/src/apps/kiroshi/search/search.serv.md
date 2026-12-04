# search.serv.ts

- **Source**: [`apps/kiroshi/search/search.serv.ts`](../../../../../../../apps/elysia/src/apps/kiroshi/search/search.serv.ts)
- **Layer / Role**: Service (Business Logic)
- **Inheritance**: `KiroshiSearchServ extends BaseService`

## Exported Types, Methods & Algorithms

### `interface SearchOptions` (L9)

### `interface SuggestionOptions` (L19)

### `class KiroshiSearchServ` extends `BaseService` (L27)

#### `constructor()` (L30)

- _No executable statements_

#### `fetchSearxJson(url, searxBase)` (L37)
Dispatches web search to upstream SearXNG core, normalizes results, caches responses, and persists encrypted search history for the user.

- **1.** `[Sequence]` Define `searxResponse`
  ```typescript
  let searxResponse: Response
  ```
- **2.** `[Try]` Try block
  - **2.1.** `[Sequence]` Assign `searxResponse`
    ```typescript
    searxResponse = await fetch(url.toString(), { headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 IRIS-Search/1.0", }, })
    ```
- **3.** `[Catch]` Catch (`fetchErr`)
  - **3.1.** `[Error]` Throws `BadGateway` — `Could not reach SearXNG instance at ${searxBase}: ${fetchErr instanceof Error ? fetchErr.message : "connection failed"}`
- **4.** `[If]` `searxResponse.status === HTTP_STATUS.FORBIDDEN`
  - **4.1.** `[Error]` Throws `BadGateway` — 'SearXNG JSON output is disabled. Please ensure 'json' is included in search.formats in SearXNG settings.yml.'
- **5.** `[If]` `searxResponse.status === HTTP_STATUS.TOO_MANY_REQUESTS`
  - **5.1.** `[Error]` Throws `TooManyRequests` (HTTP 429) — 'SearXNG rate limit exceeded. Please wait a few moments before searching again.'
- **6.** `[If]` `!searxResponse.ok`
  - **6.1.** `[Sequence]` Calls `searxResponse.text().catch` and stores result as `text`
  - **6.2.** `[Error]` Throws `BadGateway` — `SearXNG returned error ${searxResponse.status}: ${text.slice(0, KIROSHI.UPSTREAM_ERROR_SNIPPET_LENGTH)}`
- **7.** `[Sequence]` Define `json`
  ```typescript
  const json = (await searxResponse.json().catch(() => null)) as { results?: Array<Record<string, unknown>> query?: string number_of_results?: number suggestions?: Array<string | { suggestion?: string }> infoboxes?: Array<{ infobox?: string ...
  ```
- **8.** `[If]` `!json`
  - **8.1.** `[Error]` Throws `BadGateway` — 'Failed to parse SearXNG JSON response'
- **9.** `[Return]`  — `json`

#### `normalizeSearxResults(rawResults)` (L87)

- **1.** `[Return]`  — `rawResults.map((item) => { let contentStr = typeof item.content === "string" ? item.content : (item.snippet as string) || "" if (!contentStr && item.address && typeof item.address === "object") { contentStr = Object.values(item.address as Record<string, string>) .filter(Boolean) .join(", ") } ...)`

#### `buildSearxUrl(q, category, pageno, timeRange, language, safeSearch)`: `{ url: URL; searxBase: string }` (L115)

- **1.** `[Sequence]` Define `searxBase`
  ```typescript
  const searxBase = API_URLS.searXng
  ```
- **2.** `[If]` `!searxBase`
  - **2.1.** `[Error]` Throws `Error` — 'Missing required environment variable: SEARXNG_URL'
- **3.** `[Sequence]` Define `url`
  ```typescript
  const url = new URL("/search", searxBase)
  ```
- **4.** `[Sequence]` Calls `url.searchParams.set`
- **5.** `[Sequence]` Calls `url.searchParams.set`
- **6.** `[If]` `category && category !== 'general'`
  - **6.1.** `[Sequence]` Calls `url.searchParams.set`
- **7.** `[If]` `pageno > 1`
  - **7.1.** `[Sequence]` Calls `url.searchParams.set`
- **8.** `[If]` `timeRange && timeRange !== 'anytime'`
  - **8.1.** `[Sequence]` Calls `url.searchParams.set`
- **9.** `[If]` `language && language !== 'auto'`
  - **9.1.** `[Sequence]` Calls `url.searchParams.set`
- **10.** `[If]` `safeSearch`
  - **10.1.** `[Sequence]` Calls `url.searchParams.set`
- **11.** `[Return]` 
  ```json
  {
    "url": "<url>",
    "searxBase": "<searxBase>"
  }
  ```

#### `search(userId, query)` (L133)

- **1.** `[Sequence]` Define `q`
  ```typescript
  const q = query.q || ''.trim()
  ```
- **2.** `[If]` `!q`
  - **2.1.** `[Error]` Throws `BadRequest` (HTTP 400) — 'Query string 'q' is required.'
- **3.** `[Sequence]` Define `category`
  ```typescript
  const category = query.category || 'general'.toLowerCase()
  ```
- **4.** `[Sequence]` Calls `Math.max` and stores result as `pageno`
- **5.** `[Sequence]` Define `timeRange`, `language`, `safeSearch`, `isPrivateWindow`, `cacheKey`
  ```typescript
  const timeRange = query.time_range || ''
  const language = query.language || 'auto'
  const safeSearch = query.safesearch || '0'
  const isPrivateWindow = query.isPrivate === 'true' || query.isPrivate === '1'
  const cacheKey = `${category}:${language}:${safeSearch}:${timeRange}:${pageno}:${q.toLowerCase()}`
  ```
- **6.** `[Sequence]` Calls `searchCache.get` and stores result as `cached`
- **7.** `[If]` `cached`
  - **7.1.** `[If]` `!isPrivateWindow`
    - **7.1.1.** `[Warning]` Logs warning — (err) => { console.warn("Background search history failed:", err) }
  - **7.2.** `[Return]`  — `cached`
- **8.** `[If]` `!isPrivateWindow`
  - **8.1.** `[Warning]` Logs warning — (err) => { console.warn("Background search history failed:", err) }
- **9.** `[Sequence]` Calls `this.buildSearxUrl` and stores result as `{ url, searxBase }`
- **10.** `[Sequence]` Calls `performance.now` and stores result as `startTime`
- **11.** `[Sequence]` Calls `this.fetchSearxJson` and stores result as `json`
- **12.** `[Sequence]` Calls `Math.round` and stores result as `durationMs`
- **13.** `[Sequence]` Define `rawResults`
  ```typescript
  const rawResults = Array.isArray(json.results) ? json.results : []
  ```
- **14.** `[Sequence]` Calls `this.normalizeSearxResults` and stores result as `results`
- **15.** `[Sequence]` Define `rawInfoboxes`, `infoboxes`, `responsePayload`
  ```typescript
  const rawInfoboxes = Array.isArray(json.infoboxes) ? json.infoboxes : []
  const infoboxes = rawInfoboxes.map((ib) => ({ infobox: String(ib.infobox || "Information"), id: ib.id ? String(ib.id) : undefined, content: typeof ib.content === "string" ? ib.content : null, img_src: ib.img_src || null, urls: Array.isArray(ib.urls) ? ib.urls.map((u) => ({ ...)
  const responsePayload = { success: true, query: json.query || q, category, page: pageno, numberOfResults: typeof json.number_of_results === "number" ? json.number_of_results : results.length, results, ...
  ```
- **16.** `[Sequence]` Calls `searchCache.set`
- **17.** `[Return]`  — `responsePayload`

#### `getSuggestions(query)` (L213)
Fetches search autocomplete suggestions from upstream SearXNG autocompleter.

- **1.** `[Sequence]` Define `q`
  ```typescript
  const q = query.q || ''.trim()
  ```
- **2.** `[If]` `!q`
  - **2.1.** `[Return]`  — `query.format === "opensearch" ? [q, []] : { suggestions: [] }`
- **3.** `[Sequence]` Define `cacheKey`
  ```typescript
  const cacheKey = q.toLowerCase()
  ```
- **4.** `[Sequence]` Calls `suggestionCache.get` and stores result as `cached`
- **5.** `[If]` `cached`
  - **5.1.** `[If]` `query.format === 'opensearch'`
    - **5.1.1.** `[Return]`  — `[q, cached]`
  - **5.2.** `[Return]` 
    ```json
    {
      "suggestions": "<cached>"
    }
    ```
- **6.** `[Sequence]` Define `searxBase`
  ```typescript
  const searxBase = API_URLS.searXng
  ```
- **7.** `[If]` `!searxBase`
  - **7.1.** `[Error]` Throws `Error` — 'Missing required environment variable: SEARXNG_URL'
- **8.** `[Sequence]` Define `url`
  ```typescript
  const url = new URL("/autocompleter", searxBase)
  ```
- **9.** `[Sequence]` Calls `url.searchParams.set`
- **10.** `[Try]` Try block
  - **10.1.** `[Sequence]` Calls `fetch` and stores result as `res`
  - **10.2.** `[If]` `!res.ok`
    - **10.2.1.** `[Return]`  — `query.format === "opensearch" ? [q, []] : { suggestions: [] }`
  - **10.3.** `[Sequence]` Define `data`, `suggestions`
    ```typescript
    const data = (await res.json().catch(() => null)) as unknown[] | { suggestions?: string[] } | null
    let suggestions: string[] = []
    ```
  - **10.4.** `[If]` `Array.isArray(data)`
    - **10.4.1.** `[If]` `Array.isArray(data[1])`
      - **10.4.1.1.** `[Sequence]` Assign `suggestions`
        ```typescript
        suggestions = data[1].filter((s: unknown) => typeof s === "string")
        ```
    - **10.4.2.** `[Else]` Otherwise
      - **10.4.2.1.** `[Sequence]` Assign `suggestions`
        ```typescript
        suggestions = data.filter((s: unknown) => typeof s === "string")
        ```
  - **10.5.** `[Else]` Otherwise
    - **10.5.1.** `[If]` `data && Array.isArray(data.suggestions)`
      - **10.5.1.1.** `[Sequence]` Assign `suggestions`
        ```typescript
        suggestions = data.suggestions
        ```
  - **10.6.** `[Sequence]` Calls `suggestionCache.set`
  - **10.7.** `[If]` `query.format === 'opensearch'`
    - **10.7.1.** `[Return]`  — `[q, suggestions]`
  - **10.8.** `[Return]` 
    ```json
    {
      "suggestions": "<suggestions>"
    }
    ```
- **11.** `[Catch]` Catch (`err`)
  - **11.1.** `[Return]`  — `query.format === "opensearch" ? [q, []] : { suggestions: [] }`

#### `recordSearchHistoryAsync(userId, q, category)`: `Promise<void>` (L276)
Non-blocking background worker to encrypt and persist search history for the user, keeping 30-day retention pruned without blocking search query completion.

- **1.** `[Try]` Try block
  - **1.1.** `[Sequence]` Database `first` on `User` and stores it as `dbUser`
  - **1.2.** `[Sequence]` Define `userSettings`, `historyEnabled`
    ```typescript
    const userSettings = dbUser?.settings as { search?: { historyEnabled?: boolean } } || {}
    const historyEnabled = userSettings?.search?.historyEnabled !== false
    ```
  - **1.3.** `[If]` `!historyEnabled`
    - **1.3.1.** `[Return]`  — `void`
  - **1.4.** `[Sequence]` Calls `encryptConnectionData` and stores result as `encrypted`
  - **1.5.** `[Sequence]` Database `create` on `SearchHistory`
  - **1.6.** `[Sequence]` Define `thirtyDaysAgo`
    ```typescript
    const thirtyDaysAgo = new Date(Date.now() - TIME.DAYS_PER_MONTH * TIME.MS_PER_DAY)
    ```
  - **1.7.** `[Sequence]` Database `deleteAll` on `SearchHistory`
- **2.** `[Catch]` Catch (`err`)
  - **2.1.** `[Warning]` Logs warning — '[Kiroshi] Background search history persistence failed:', err

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [apps/kiroshi/constants.ts](../constants.md) ([[apps/kiroshi/constants]]) — `CACHE_TTL`, `HTTP_STATUS`, `KIROSHI`, `TIME`
- [constants.ts](../../../constants.md) ([[constants]]) — `API_URLS`
- [core/base/base.serv.ts](../../../core/base/base.serv.md) ([[core/base/base.serv]]) — `BaseService`
- [core/utils/cache.ts](../../../core/utils/cache.md) ([[core/utils/cache]]) — `cache`
- [core/errors/http-errors.ts](../../../core/errors/http-errors.md) ([[core/errors/http-errors]]) — `BadRequest`, `BadGateway`, `TooManyRequests`

### External / Workspace Packages
- `@NamelessLiberty/db` — `prisma`
- `@NamelessLiberty/connections` — `encryptConnectionData`

### Called By / Imported By
- [apps/kiroshi/search/search.ctrl.ts](./search.ctrl.md) ([[apps/kiroshi/search/search.ctrl]]) — `KiroshiSearchServ`
