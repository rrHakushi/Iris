# session.ts

- **Source**: [`core/plugins/session.ts`](../../../../../../apps/elysia/src/core/plugins/session.ts)
- **Layer / Role**: Core Infrastructure

## Exported Types, Methods & Algorithms

### `type DatabaseClient` (L10)

### `interface SessionUser` (L12)

### `function invalidateUserSessionCache` (L39)

- **1.** `[Sequence]` Cache `del`

### `function invalidateApiKeyCache` (L45)

- **1.** `[Sequence]` Cache `del`

### `class Session` (L49)

#### `constructor(user, token = null)` (L54)

- **1.** `[Sequence]` Assign `this.user`
  ```typescript
  this.user = user
  ```
- **2.** `[Sequence]` Assign `this.isAuthenticated`
  ```typescript
  this.isAuthenticated = user !== null
  ```
- **3.** `[Sequence]` Assign `this.token`
  ```typescript
  this.token = token
  ```

#### `getUser()`: `SessionUser | null` (L60)

- **1.** `[Return]`  — `this.user`

#### `requireUser()`: `SessionUser` (L64)

- **1.** `[If]` `!this.user`
  - **1.1.** `[Error]` Throws `Unauthorized` (HTTP 401) — 'Authentication required'
- **2.** `[Return]`  — `this.user`

### `function resolveSessionFromRequest` (L156)

Resolves an authenticated user session from a Request. Supports: 1. Bearer Token (`Authorization: Bearer <jwt>`) 2. Session Cookie (`Cookie: session=<jwt>`) 3. Signed JWT API Key (`x-api-key`, `apikey`, `x-api`, `Authorization: ApiKey <jwt>`, or Bearer) 4. OAuth 2.0 Access Token (`Authorization: Bearer <oauth_token>`)

- **1.** `[Sequence]` Calls `request.headers.get` and stores result as `authHeader`
- **2.** `[Sequence]` Define `rawToken`, `fromBearerOrCookie`
  ```typescript
  let rawToken: string | null = null
  let fromBearerOrCookie = false
  ```
- **3.** `[If]` `injectedBearer && injectedBearer.trim().length > 0`
  - **3.1.** `[Sequence]` Assign `rawToken`
    ```typescript
    rawToken = injectedBearer.trim()
    ```
  - **3.2.** `[Sequence]` Assign `fromBearerOrCookie`
    ```typescript
    fromBearerOrCookie = true
    ```
- **4.** `[Else]` Otherwise
  - **4.1.** `[If]` `authHeader?.startsWith("Bearer ")`
    - **4.1.1.** `[Sequence]` Assign `rawToken`
      ```typescript
      rawToken = authHeader.slice("Bearer ".length).trim()
      ```
    - **4.1.2.** `[Sequence]` Assign `fromBearerOrCookie`
      ```typescript
      fromBearerOrCookie = true
      ```
- **5.** `[If]` `!rawToken`
  - **5.1.** `[If]` `injectedSessionCookie && injectedSessionCookie.trim().length > 0`
    - **5.1.1.** `[Sequence]` Assign `rawToken`
      ```typescript
      rawToken = injectedSessionCookie.trim()
      ```
    - **5.1.2.** `[Sequence]` Assign `fromBearerOrCookie`
      ```typescript
      fromBearerOrCookie = true
      ```
  - **5.2.** `[Else]` Otherwise
    - **5.2.1.** `[Sequence]` Calls `extractSessionCookie` and stores result as `cookieToken`
    - **5.2.2.** `[If]` `cookieToken`
      - **5.2.2.1.** `[Sequence]` Assign `rawToken`
        ```typescript
        rawToken = cookieToken
        ```
      - **5.2.2.2.** `[Sequence]` Assign `fromBearerOrCookie`
        ```typescript
        fromBearerOrCookie = true
        ```
- **6.** `[Sequence]` Define `apiKeyHeader`, `candidateJwt`
  ```typescript
  const apiKeyHeader = request.headers.get('x-api-key') || request.headers.get('apikey') || request.headers.get('x-api') || authHeader?.startsWith("ApiKey ") ? authHeader.slice("ApiKey ".length).trim() : null
  const candidateJwt = rawToken || apiKeyHeader?.trim() || null
  ```
- **7.** `[If]` `candidateJwt`
  - **7.1.** `[Try]` Try block
    - **7.1.1.** `[Sequence]` Calls `verifyJwtToken` and stores result as `payload`
    - **7.1.2.** `[If]` `payload`
      - **7.1.2.1.** `[If]` `payload.type === 'apikey' && typeofpayload.keyId === 'string'`
        - **7.1.2.1.1.** `[Sequence]` Calls `getCachedApiKeyRecord` and stores result as `cachedKey`
        - **7.1.2.1.2.** `[If]` `cachedKey && cachedKey.hash === hashApiKey(candidateJwt) && !cachedKey.expiresAt || cachedKey.expiresAt > Date.now()`
          - **7.1.2.1.2.1.** `[Return]` 
            ```json
            {
              "user": {
                "id": "<String(payload.id)>",
                "username": "<String(payload.username ?? '').trim()>",
                "email": "<typeof payload.email === \"string\" && payload.email.length > 0 ? payload.email : null>",
                "permissions": "<Array.isArray(payload.permissions) ? [...payload.permissions] : []>"
              },
              "token": null
            }
            ```
        - **7.1.2.1.3.** `[Return]` 
          ```json
          {
            "user": null,
            "token": null
          }
          ```
      - **7.1.2.2.** `[If]` `typeofpayload.id === 'string' && payload.id.length > 0`
        - **7.1.2.2.1.** `[Sequence]` Calls `getCachedSessionUser` and stores result as `dbUser`
        - **7.1.2.2.2.** `[If]` `dbUser`
          - **7.1.2.2.2.1.** `[Sequence]` Define `isRevoked`
            ```typescript
            let isRevoked = false
            ```
          - **7.1.2.2.2.2.** `[If]` `dbUser.passwordChangedAt && typeofpayload.iat === 'number'`
            - **7.1.2.2.2.2.1.** `[Sequence]` Calls `Math.floor` and stores result as `pwdChangedSeconds`
            - **7.1.2.2.2.2.2.** `[If]` `payload.iat < pwdChangedSeconds`
              - **7.1.2.2.2.2.2.1.** `[Sequence]` Assign `isRevoked`
                ```typescript
                isRevoked = true
                ```
          - **7.1.2.2.2.3.** `[If]` `!isRevoked`
            - **7.1.2.2.2.3.1.** `[Return]` 
              ```json
              {
                "user": {
                  "id": "<dbUser.id>",
                  "username": "<dbUser.username>",
                  "email": "<dbUser.email>",
                  "permissions": [
                    "<...dbUser.permissions>"
                  ]
                },
                "token": "<candidateJwt>"
              }
              ```
        - **7.1.2.2.3.** `[Return]` 
          ```json
          {
            "user": null,
            "token": null
          }
          ```
  - **7.2.** `[Catch]` Catch (`err`)
  - **7.3.** `[If]` `fromBearerOrCookie && rawToken`
    - **7.3.1.** `[Try]` Try block
      - **7.3.1.1.** `[Sequence]` Database `first` on `OAuthAccessToken` and stores it as `oauthToken`
      - **7.3.1.2.** `[If]` `oauthToken && oauthToken.user && !oauthToken.revokedAt && toDate(oauthToken.expiresAt).getTime() > Date.now()`
        - **7.3.1.2.1.** `[Return]` 
          ```json
          {
            "user": {
              "id": "<oauthToken.user.id>",
              "username": "<oauthToken.user.username.trim()>",
              "email": "<oauthToken.user.email>",
              "permissions": [
                "<...oauthToken.user.permissions>"
              ]
            },
            "token": "<rawToken>"
          }
          ```
    - **7.3.2.** `[Catch]` Catch (`err`)
- **8.** `[Return]` 
  ```json
  {
    "user": null,
    "token": null
  }
  ```

### `interface SessionPluginOptions` (L300)

### `const session` (L326)

Elysia session plugin providing request-scoped session resolution. Reuses a singleton plugin instance when called without custom options.

- **1.** `[If]` `options?.prisma && options.prisma !== defaultPrisma`
  - **1.1.** `[Return]`  — `createSessionPlugin(options.prisma)`
- **2.** `[Return]`  — `sharedSessionPlugin`

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [constants.ts](../../constants.md) ([[constants]]) — `TIME`
- [core/errors/http-errors.ts](../errors/http-errors.md) ([[core/errors/http-errors]]) — `Unauthorized`
- [core/utils/auth-crypto.ts](../utils/auth-crypto.md) ([[core/utils/auth-crypto]]) — `hashApiKey`, `verifyJwtToken`
- [core/utils/cache.ts](../utils/cache.md) ([[core/utils/cache]]) — `cache`

### External / Workspace Packages
- `elysia` — `Elysia`
- `@elysia/bearer` — `bearer`
- `@NamelessLiberty/db` — `defaultPrisma`, `toDate`
- `@NamelessLiberty/db` — `PrismaClient`

### Called By / Imported By
- [apps/akaromi/ciphers/ciphers.ctrl.ts](../../apps/akaromi/ciphers/ciphers.ctrl.md) ([[apps/akaromi/ciphers/ciphers.ctrl]]) — `session`
- [apps/akaromi/encryption/encryption.ctrl.ts](../../apps/akaromi/encryption/encryption.ctrl.md) ([[apps/akaromi/encryption/encryption.ctrl]]) — `session`
- [apps/akaromi/vault/vault.ctrl.ts](../../apps/akaromi/vault/vault.ctrl.md) ([[apps/akaromi/vault/vault.ctrl]]) — `session`
- [apps/borealis/anime/anime.ctrl.ts](../../apps/borealis/anime/anime.ctrl.md) ([[apps/borealis/anime/anime.ctrl]]) — `session`
- [apps/borealis/books/books.ctrl.ts](../../apps/borealis/books/books.ctrl.md) ([[apps/borealis/books/books.ctrl]]) — `session`
- [apps/borealis/calendar/calendar.ctrl.ts](../../apps/borealis/calendar/calendar.ctrl.md) ([[apps/borealis/calendar/calendar.ctrl]]) — `session`
- [apps/borealis/games/games.ctrl.ts](../../apps/borealis/games/games.ctrl.md) ([[apps/borealis/games/games.ctrl]]) — `session`
- [apps/borealis/lists/lists.ctrl.ts](../../apps/borealis/lists/lists.ctrl.md) ([[apps/borealis/lists/lists.ctrl]]) — `session`
- [apps/borealis/manga/manga.ctrl.ts](../../apps/borealis/manga/manga.ctrl.md) ([[apps/borealis/manga/manga.ctrl]]) — `session`
- [apps/borealis/movies/movies.ctrl.ts](../../apps/borealis/movies/movies.ctrl.md) ([[apps/borealis/movies/movies.ctrl]]) — `session`
- [apps/borealis/music/music.ctrl.ts](../../apps/borealis/music/music.ctrl.md) ([[apps/borealis/music/music.ctrl]]) — `session`
- [apps/borealis/other/other.ctrl.ts](../../apps/borealis/other/other.ctrl.md) ([[apps/borealis/other/other.ctrl]]) — `session`
- [apps/borealis/playlists/playlists.ctrl.ts](../../apps/borealis/playlists/playlists.ctrl.md) ([[apps/borealis/playlists/playlists.ctrl]]) — `session`
- [apps/borealis/sync/full-update.ctrl.ts](../../apps/borealis/sync/full-update.ctrl.md) ([[apps/borealis/sync/full-update.ctrl]]) — `session`
- [apps/borealis/tv/tv.ctrl.ts](../../apps/borealis/tv/tv.ctrl.md) ([[apps/borealis/tv/tv.ctrl]]) — `session`
- [apps/eleuthia/activity/activity.ctrl.ts](../../apps/eleuthia/activity/activity.ctrl.md) ([[apps/eleuthia/activity/activity.ctrl]]) — `session`
- [apps/eleuthia/apikeys/apikeys.ctrl.ts](../../apps/eleuthia/apikeys/apikeys.ctrl.md) ([[apps/eleuthia/apikeys/apikeys.ctrl]]) — `session`
- [apps/eleuthia/apikeys/apikeys.serv.ts](../../apps/eleuthia/apikeys/apikeys.serv.md) ([[apps/eleuthia/apikeys/apikeys.serv]]) — `invalidateApiKeyCache`
- [apps/eleuthia/auth/auth.ctrl.ts](../../apps/eleuthia/auth/auth.ctrl.md) ([[apps/eleuthia/auth/auth.ctrl]]) — `session`
- [apps/eleuthia/auth/auth.serv.ts](../../apps/eleuthia/auth/auth.serv.md) ([[apps/eleuthia/auth/auth.serv]]) — `invalidateUserSessionCache`
- [apps/eleuthia/backupcodes/backupcodes.ctrl.ts](../../apps/eleuthia/backupcodes/backupcodes.ctrl.md) ([[apps/eleuthia/backupcodes/backupcodes.ctrl]]) — `session`
- [apps/eleuthia/bookmarks/bookmarks.ctrl.ts](../../apps/eleuthia/bookmarks/bookmarks.ctrl.md) ([[apps/eleuthia/bookmarks/bookmarks.ctrl]]) — `session`
- [apps/eleuthia/comments/comments.ctrl.ts](../../apps/eleuthia/comments/comments.ctrl.md) ([[apps/eleuthia/comments/comments.ctrl]]) — `session`
- [apps/eleuthia/connections/connections.ctrl.ts](../../apps/eleuthia/connections/connections.ctrl.md) ([[apps/eleuthia/connections/connections.ctrl]]) — `session`
- [apps/eleuthia/email-2fa/email-2fa.ctrl.ts](../../apps/eleuthia/email-2fa/email-2fa.ctrl.md) ([[apps/eleuthia/email-2fa/email-2fa.ctrl]]) — `session`
- [apps/eleuthia/favorites/favorites.ctrl.ts](../../apps/eleuthia/favorites/favorites.ctrl.md) ([[apps/eleuthia/favorites/favorites.ctrl]]) — `session`
- [apps/eleuthia/friends/friends.ctrl.ts](../../apps/eleuthia/friends/friends.ctrl.md) ([[apps/eleuthia/friends/friends.ctrl]]) — `session`
- [apps/eleuthia/notifications/notifications.ctrl.ts](../../apps/eleuthia/notifications/notifications.ctrl.md) ([[apps/eleuthia/notifications/notifications.ctrl]]) — `session`
- [apps/eleuthia/oauth/oauth.ctrl.ts](../../apps/eleuthia/oauth/oauth.ctrl.md) ([[apps/eleuthia/oauth/oauth.ctrl]]) — `session`
- [apps/eleuthia/oauth/oauth.serv.ts](../../apps/eleuthia/oauth/oauth.serv.md) ([[apps/eleuthia/oauth/oauth.serv]]) — `SessionUser`
- [apps/eleuthia/passkeys/passkeys.ctrl.ts](../../apps/eleuthia/passkeys/passkeys.ctrl.md) ([[apps/eleuthia/passkeys/passkeys.ctrl]]) — `session`
- [apps/eleuthia/qc/qc.ctrl.ts](../../apps/eleuthia/qc/qc.ctrl.md) ([[apps/eleuthia/qc/qc.ctrl]]) — `session`
- [apps/eleuthia/recommendations/recommendations.ctrl.ts](../../apps/eleuthia/recommendations/recommendations.ctrl.md) ([[apps/eleuthia/recommendations/recommendations.ctrl]]) — `session`
- [apps/eleuthia/totp/totp.ctrl.ts](../../apps/eleuthia/totp/totp.ctrl.md) ([[apps/eleuthia/totp/totp.ctrl]]) — `session`
- [apps/eleuthia/users/users.ctrl.ts](../../apps/eleuthia/users/users.ctrl.md) ([[apps/eleuthia/users/users.ctrl]]) — `session`
- [apps/kiroshi/history/history.ctrl.ts](../../apps/kiroshi/history/history.ctrl.md) ([[apps/kiroshi/history/history.ctrl]]) — `session`
- [apps/kiroshi/search/search.ctrl.ts](../../apps/kiroshi/search/search.ctrl.md) ([[apps/kiroshi/search/search.ctrl]]) — `session`
- [apps/kiroshi/settings/settings.ctrl.ts](../../apps/kiroshi/settings/settings.ctrl.md) ([[apps/kiroshi/settings/settings.ctrl]]) — `session`
- [apps/reliquary/reliquary.ctrl.ts](../../apps/reliquary/reliquary.ctrl.md) ([[apps/reliquary/reliquary.ctrl]]) — `session`
- [apps/servarr/core/servarr.ctrl.ts](../../apps/servarr/core/servarr.ctrl.md) ([[apps/servarr/core/servarr.ctrl]]) — `session`
- [apps/servarr/extended/servarr-extended.ctrl.ts](../../apps/servarr/extended/servarr-extended.ctrl.md) ([[apps/servarr/extended/servarr-extended.ctrl]]) — `session`
- [apps/tesseract/signaling/tesseract.ctrl.ts](../../apps/tesseract/signaling/tesseract.ctrl.md) ([[apps/tesseract/signaling/tesseract.ctrl]]) — `session`
- [apps/tesseract/signaling/tesseract.serv.ts](../../apps/tesseract/signaling/tesseract.serv.md) ([[apps/tesseract/signaling/tesseract.serv]]) — `resolveSessionFromRequest`
- [server.ts](../../server.md) ([[server]]) — `resolveSessionFromRequest`
