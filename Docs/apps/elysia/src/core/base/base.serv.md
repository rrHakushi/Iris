# base.serv.ts

- **Source**: [`core/base/base.serv.ts`](../../../../../../apps/elysia/src/core/base/base.serv.ts)
- **Layer / Role**: Service (Business Logic)
- **Extended By**: [`AkaromiCiphersServ`](../../apps/akaromi/ciphers/ciphers.serv.md) ([[apps/akaromi/ciphers/ciphers.serv]]), [`AkaromiEncryptionService`](../../apps/akaromi/encryption/encryption.serv.md) ([[apps/akaromi/encryption/encryption.serv]]), [`AkaromiVaultService`](../../apps/akaromi/vault/vault.serv.md) ([[apps/akaromi/vault/vault.serv]]), [`BaseBorealisMediaService`](../../apps/borealis/_shared/base-media.serv.md) ([[apps/borealis/_shared/base-media.serv]]), [`MediaStatsServ`](../../apps/borealis/_shared/media-stats.serv.md) ([[apps/borealis/_shared/media-stats.serv]]), [`BorealisCalendarServ`](../../apps/borealis/calendar/calendar.serv.md) ([[apps/borealis/calendar/calendar.serv]]), [`BorealisEntitiesServ`](../../apps/borealis/entities/entities.serv.md) ([[apps/borealis/entities/entities.serv]]), [`BaseBorealisListService`](../../apps/borealis/lists/_base/base-list.serv.md) ([[apps/borealis/lists/_base/base-list.serv]]), [`BaseMediaStatsService`](../../apps/borealis/lists/_base/base-stats.serv.md) ([[apps/borealis/lists/_base/base-stats.serv]]), [`BorealisPlaylistsServ`](../../apps/borealis/playlists/playlists.serv.md) ([[apps/borealis/playlists/playlists.serv]]), [`BorealisExternalSearchServ`](../../apps/borealis/search/external-search.serv.md) ([[apps/borealis/search/external-search.serv]]), [`BorealisSearchServ`](../../apps/borealis/search/search.serv.md) ([[apps/borealis/search/search.serv]]), [`BaseMfaService`](../../apps/eleuthia/_shared/base-mfa.serv.md) ([[apps/eleuthia/_shared/base-mfa.serv]]), [`ActivityServ`](../../apps/eleuthia/activity/activity.serv.md) ([[apps/eleuthia/activity/activity.serv]]), [`EleuthiaApiKeysServ`](../../apps/eleuthia/apikeys/apikeys.serv.md) ([[apps/eleuthia/apikeys/apikeys.serv]]), [`EleuthiaAuthServ`](../../apps/eleuthia/auth/auth.serv.md) ([[apps/eleuthia/auth/auth.serv]]), [`EleuthiaBookmarksServ`](../../apps/eleuthia/bookmarks/bookmarks.serv.md) ([[apps/eleuthia/bookmarks/bookmarks.serv]]), [`EleuthiaCommentsServ`](../../apps/eleuthia/comments/comments.serv.md) ([[apps/eleuthia/comments/comments.serv]]), [`EleuthiaConnectionsServ`](../../apps/eleuthia/connections/connections.serv.md) ([[apps/eleuthia/connections/connections.serv]]), [`EleuthiaFavoritesServ`](../../apps/eleuthia/favorites/favorites.serv.md) ([[apps/eleuthia/favorites/favorites.serv]]), [`EleuthiaFriendsServ`](../../apps/eleuthia/friends/friends.serv.md) ([[apps/eleuthia/friends/friends.serv]]), [`EleuthiaNotificationsServ`](../../apps/eleuthia/notifications/notifications.serv.md) ([[apps/eleuthia/notifications/notifications.serv]]), [`EleuthiaOAuthServ`](../../apps/eleuthia/oauth/oauth.serv.md) ([[apps/eleuthia/oauth/oauth.serv]]), [`PublicAssetsServ`](../../apps/eleuthia/public/public.serv.md) ([[apps/eleuthia/public/public.serv]]), [`EleuthiaQcServ`](../../apps/eleuthia/qc/qc.serv.md) ([[apps/eleuthia/qc/qc.serv]]), [`EleuthiaRecommendationsServ`](../../apps/eleuthia/recommendations/recommendations.serv.md) ([[apps/eleuthia/recommendations/recommendations.serv]]), [`EleuthiaUsersServ`](../../apps/eleuthia/users/users.serv.md) ([[apps/eleuthia/users/users.serv]]), [`KiroshiHistoryServ`](../../apps/kiroshi/history/history.serv.md) ([[apps/kiroshi/history/history.serv]]), [`KiroshiSearchServ`](../../apps/kiroshi/search/search.serv.md) ([[apps/kiroshi/search/search.serv]]), [`KiroshiSettingsService`](../../apps/kiroshi/settings/settings.serv.md) ([[apps/kiroshi/settings/settings.serv]]), [`ReliquaryServ`](../../apps/reliquary/reliquary.serv.md) ([[apps/reliquary/reliquary.serv]]), [`ServarrServ`](../../apps/servarr/core/servarr.serv.md) ([[apps/servarr/core/servarr.serv]]), [`ServarrExtendedServ`](../../apps/servarr/extended/servarr-extended.serv.md) ([[apps/servarr/extended/servarr-extended.serv]]), [`ServarrRealtimeServ`](../../apps/servarr/realtime/servarr-realtime.serv.md) ([[apps/servarr/realtime/servarr-realtime.serv]]), [`EmailServiceImpl`](../email/email.serv.md) ([[core/email/email.serv]])

## Exported Types, Methods & Algorithms

### `class BaseService` (L12)

Abstract foundation for all IRIS Elysia application services. Provides structured logging, shared pagination clamping, authorization guards, and controlled access to the existing `@NamelessLiberty/cache` manager.

#### `constructor(loggerName)` (L16)

- **1.** `[Sequence]` Assign `this.logger`
  ```typescript
  this.logger = new LogFactory(loggerName)
  ```

#### `clampPagination(pageRaw, limitRaw, defaultLimit = PAGINATION.DEFAULT_LIMIT, maxLimit = PAGINATION.MAX_LIMIT)`: `{ page: number; limit: number; skip: number }` (L24)
Clamps pagination query parameters into safe bounded integers.

- **1.** `[Sequence]` Calls `Math.max` and stores result as `page`
- **2.** `[Sequence]` Calls `Math.max` and stores result as `limit`
- **3.** `[Sequence]` Define `skip`
  ```typescript
  const skip = page - 1 * limit
  ```
- **4.** `[Return]` 
  ```json
  {
    "page": "<page>",
    "limit": "<limit>",
    "skip": "<skip>"
  }
  ```

#### `isAdmin(permissions)`: `boolean` (L43)
Checks whether a user's permission bitfield includes ADMINISTRATOR privileges.

- **1.** `[If]` `!permissions || permissions.length === 0`
  - **1.1.** `[Return]`  — `false`
- **2.** `[Return]`  — `new IRISBitField(permissions).has(IRISFlags.ADMINISTRATOR)`

#### `assertOwnerOrAdmin(ownerId, callerId, permissions, resourceLabel = 'resource')`: `void` (L51)
Verifies that the authenticated caller owns a resource or holds ADMINISTRATOR privileges.

- **1.** `[If]` `ownerId === callerId`
  - **1.1.** `[Return]`  — `void`
- **2.** `[If]` `this.isAdmin(permissions)`
  - **2.1.** `[Return]`  — `void`
- **3.** `[Error]` Throws `Forbidden` (HTTP 403) — `You do not have permission to modify this ${resourceLabel}.`

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [constants.ts](../../constants.md) ([[constants]]) — `PAGINATION`
- [core/errors/http-errors.ts](../errors/http-errors.md) ([[core/errors/http-errors]]) — `Forbidden`
- [core/utils/cache.ts](../utils/cache.md) ([[core/utils/cache]]) — `cache`

### External / Workspace Packages
- `@NamelessLiberty/logger` — `LogFactory`
- `@NamelessLiberty/permissions` — `IRISBitField`, `IRISFlags`

### Called By / Imported By
- [apps/akaromi/ciphers/ciphers.serv.ts](../../apps/akaromi/ciphers/ciphers.serv.md) ([[apps/akaromi/ciphers/ciphers.serv]]) — `BaseService`
- [apps/akaromi/encryption/encryption.serv.ts](../../apps/akaromi/encryption/encryption.serv.md) ([[apps/akaromi/encryption/encryption.serv]]) — `BaseService`
- [apps/akaromi/vault/vault.serv.ts](../../apps/akaromi/vault/vault.serv.md) ([[apps/akaromi/vault/vault.serv]]) — `BaseService`
- [apps/borealis/_shared/base-media.serv.ts](../../apps/borealis/_shared/base-media.serv.md) ([[apps/borealis/_shared/base-media.serv]]) — `BaseService`
- [apps/borealis/_shared/media-stats.serv.ts](../../apps/borealis/_shared/media-stats.serv.md) ([[apps/borealis/_shared/media-stats.serv]]) — `BaseService`
- [apps/borealis/calendar/calendar.serv.ts](../../apps/borealis/calendar/calendar.serv.md) ([[apps/borealis/calendar/calendar.serv]]) — `BaseService`
- [apps/borealis/entities/entities.serv.ts](../../apps/borealis/entities/entities.serv.md) ([[apps/borealis/entities/entities.serv]]) — `BaseService`
- [apps/borealis/lists/_base/base-list.serv.ts](../../apps/borealis/lists/_base/base-list.serv.md) ([[apps/borealis/lists/_base/base-list.serv]]) — `BaseService`
- [apps/borealis/lists/_base/base-stats.serv.ts](../../apps/borealis/lists/_base/base-stats.serv.md) ([[apps/borealis/lists/_base/base-stats.serv]]) — `BaseService`
- [apps/borealis/playlists/playlists.serv.ts](../../apps/borealis/playlists/playlists.serv.md) ([[apps/borealis/playlists/playlists.serv]]) — `BaseService`
- [apps/borealis/search/external-search.serv.ts](../../apps/borealis/search/external-search.serv.md) ([[apps/borealis/search/external-search.serv]]) — `BaseService`
- [apps/borealis/search/search.serv.ts](../../apps/borealis/search/search.serv.md) ([[apps/borealis/search/search.serv]]) — `BaseService`
- [apps/eleuthia/_shared/base-mfa.serv.ts](../../apps/eleuthia/_shared/base-mfa.serv.md) ([[apps/eleuthia/_shared/base-mfa.serv]]) — `BaseService`
- [apps/eleuthia/activity/activity.serv.ts](../../apps/eleuthia/activity/activity.serv.md) ([[apps/eleuthia/activity/activity.serv]]) — `BaseService`
- [apps/eleuthia/apikeys/apikeys.serv.ts](../../apps/eleuthia/apikeys/apikeys.serv.md) ([[apps/eleuthia/apikeys/apikeys.serv]]) — `BaseService`
- [apps/eleuthia/auth/auth.serv.ts](../../apps/eleuthia/auth/auth.serv.md) ([[apps/eleuthia/auth/auth.serv]]) — `BaseService`
- [apps/eleuthia/bookmarks/bookmarks.serv.ts](../../apps/eleuthia/bookmarks/bookmarks.serv.md) ([[apps/eleuthia/bookmarks/bookmarks.serv]]) — `BaseService`
- [apps/eleuthia/comments/comments.serv.ts](../../apps/eleuthia/comments/comments.serv.md) ([[apps/eleuthia/comments/comments.serv]]) — `BaseService`
- [apps/eleuthia/connections/connections.serv.ts](../../apps/eleuthia/connections/connections.serv.md) ([[apps/eleuthia/connections/connections.serv]]) — `BaseService`
- [apps/eleuthia/favorites/favorites.serv.ts](../../apps/eleuthia/favorites/favorites.serv.md) ([[apps/eleuthia/favorites/favorites.serv]]) — `BaseService`
- [apps/eleuthia/friends/friends.serv.ts](../../apps/eleuthia/friends/friends.serv.md) ([[apps/eleuthia/friends/friends.serv]]) — `BaseService`
- [apps/eleuthia/notifications/notifications.serv.ts](../../apps/eleuthia/notifications/notifications.serv.md) ([[apps/eleuthia/notifications/notifications.serv]]) — `BaseService`
- [apps/eleuthia/oauth/oauth.serv.ts](../../apps/eleuthia/oauth/oauth.serv.md) ([[apps/eleuthia/oauth/oauth.serv]]) — `BaseService`
- [apps/eleuthia/public/public.serv.ts](../../apps/eleuthia/public/public.serv.md) ([[apps/eleuthia/public/public.serv]]) — `BaseService`
- [apps/eleuthia/qc/qc.serv.ts](../../apps/eleuthia/qc/qc.serv.md) ([[apps/eleuthia/qc/qc.serv]]) — `BaseService`
- [apps/eleuthia/recommendations/recommendations.serv.ts](../../apps/eleuthia/recommendations/recommendations.serv.md) ([[apps/eleuthia/recommendations/recommendations.serv]]) — `BaseService`
- [apps/eleuthia/users/users.serv.ts](../../apps/eleuthia/users/users.serv.md) ([[apps/eleuthia/users/users.serv]]) — `BaseService`
- [apps/kiroshi/history/history.serv.ts](../../apps/kiroshi/history/history.serv.md) ([[apps/kiroshi/history/history.serv]]) — `BaseService`
- [apps/kiroshi/search/search.serv.ts](../../apps/kiroshi/search/search.serv.md) ([[apps/kiroshi/search/search.serv]]) — `BaseService`
- [apps/kiroshi/settings/settings.serv.ts](../../apps/kiroshi/settings/settings.serv.md) ([[apps/kiroshi/settings/settings.serv]]) — `BaseService`
- [apps/reliquary/reliquary.serv.ts](../../apps/reliquary/reliquary.serv.md) ([[apps/reliquary/reliquary.serv]]) — `BaseService`
- [apps/servarr/core/servarr.serv.ts](../../apps/servarr/core/servarr.serv.md) ([[apps/servarr/core/servarr.serv]]) — `BaseService`
- [apps/servarr/extended/servarr-extended.serv.ts](../../apps/servarr/extended/servarr-extended.serv.md) ([[apps/servarr/extended/servarr-extended.serv]]) — `BaseService`
- [apps/servarr/realtime/servarr-realtime.serv.ts](../../apps/servarr/realtime/servarr-realtime.serv.md) ([[apps/servarr/realtime/servarr-realtime.serv]]) — `BaseService`
- [core/email/email.serv.ts](../email/email.serv.md) ([[core/email/email.serv]]) — `BaseService`
