# session.ts

- **Source**: [`core/plugins/session.ts`](../../../../../../apps/elysia/src/core/plugins/session.ts)
- **Layer / Role**: Core Infrastructure

## Exported Types, Methods & Algorithms

### `type DatabaseClient` (L10)

### `interface SessionUser` (L12)

### `function invalidateUserSessionCache` (L36)

- **1.** `[Sequence]` Cache `del`

### `function invalidateApiKeyCache` (L40)

- **1.** `[Sequence]` Cache `del`

### `class Session` (L44)

#### `constructor(user, token = null)` (L49)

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

#### `getUser()`: `SessionUser | null` (L55)

- **1.** `[Return]`  — `this.user`

#### `requireUser()`: `SessionUser` (L59)

- **1.** `[If]` `!this.user`
  - **1.1.** `[Error]` Throws `Unauthorized` (HTTP 401) — 'Authentication required'
- **2.** `[Return]`  — `this.user`

### `function resolveSessionFromRequest` (L172)

- **1.** `[Sequence]` Calls `extractRequestCredentials` and stores result as `{ rawToken, fromBearerOrCookie, candidateJwt }`
- **2.** `[If]` `candidateJwt`
  - **2.1.** `[Try]` Try block
    - **2.1.1.** `[Sequence]` Calls `verifyJwtToken` and stores result as `payload`
    - **2.1.2.** `[If]` `payload`
      - **2.1.2.1.** `[If]` `payload.type === 'apikey' && typeofpayload.keyId === 'string'`
        - **2.1.2.1.1.** `[Sequence]` Calls `getCachedApiKeyRecord` and stores result as `cachedKey`
        - **2.1.2.1.2.** `[If]` `cachedKey && cachedKey.hash === hashApiKey(candidateJwt) && !cachedKey.expiresAt || cachedKey.expiresAt > Date.now()`
          - **2.1.2.1.2.1.** `[Return]` 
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
        - **2.1.2.1.3.** `[Return]` 
          ```json
          {
            "user": null,
            "token": null
          }
          ```
      - **2.1.2.2.** `[If]` `typeofpayload.id === 'string' && payload.id.length > 0`
        - **2.1.2.2.1.** `[Sequence]` Calls `getCachedSessionUser` and stores result as `dbUser`
        - **2.1.2.2.2.** `[If]` `dbUser`
          - **2.1.2.2.2.1.** `[Sequence]` Define `isRevoked`
            ```typescript
            let isRevoked = false
            ```
          - **2.1.2.2.2.2.** `[If]` `dbUser.passwordChangedAt && typeofpayload.iat === 'number'`
            - **2.1.2.2.2.2.1.** `[Sequence]` Calls `Math.floor` and stores result as `pwdChangedSeconds`
            - **2.1.2.2.2.2.2.** `[If]` `payload.iat < pwdChangedSeconds`
              - **2.1.2.2.2.2.2.1.** `[Sequence]` Assign `isRevoked`
                ```typescript
                isRevoked = true
                ```
          - **2.1.2.2.2.3.** `[If]` `!isRevoked`
            - **2.1.2.2.2.3.1.** `[Return]` 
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
        - **2.1.2.2.3.** `[Return]` 
          ```json
          {
            "user": null,
            "token": null
          }
          ```
  - **2.2.** `[Catch]` Catch (`err`)
  - **2.3.** `[If]` `fromBearerOrCookie && rawToken`
    - **2.3.1.** `[Try]` Try block
      - **2.3.1.1.** `[Sequence]` Database `first` on `OAuthAccessToken` and stores it as `oauthToken`
      - **2.3.1.2.** `[If]` `oauthToken && oauthToken.user && !oauthToken.revokedAt && toDate(oauthToken.expiresAt).getTime() > Date.now()`
        - **2.3.1.2.1.** `[Return]` 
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
    - **2.3.2.** `[Catch]` Catch (`err`)
- **3.** `[Return]` 
  ```json
  {
    "user": null,
    "token": null
  }
  ```

### `interface SessionPluginOptions` (L257)

### `const session` (L292)

Elysia session plugin providing plugin-scoped session resolution. Reuses a singleton plugin instance when called without custom options.

- **Scope (`"plugin"`):** Only runs on controllers that call `.use(session())` (and their children), without leaking to sibling controllers or parent apps.
- **Per-route opt-out (`skipSession: true`):** Pass `{ skipSession: true }` in a route's options to skip `resolveSessionFromRequest` on that route (the `transform` macro marks the `Request` in a `WeakSet`, and `derive` returns `new Session(null, null)`).

```ts
export const exampleCtrl = new Elysia({ prefix: "/example" })
  .use(session())
  .post(
    "/public-action",
    {
      skipSession: true,
      body: ExampleModel.body,
    },
    async ({ body }) => {
      // Session extraction is skipped for this route
      return { ok: true }
    }
  )
```

- **1.** `[If]` `options?.prisma && options.prisma !== defaultPrisma`
  - **1.1.** `[Return]`  — `createSessionPlugin(options.prisma)`
- **2.** `[Return]`  — `sharedSessionPlugin`

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [constants.ts](../../constants.md) ([[constants]]) — `CACHE_TTL`, `IS_TEST`, `TIME`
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
