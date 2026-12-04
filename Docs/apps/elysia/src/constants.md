# constants.ts

- **Source**: [`constants.ts`](../../../../apps/elysia/src/constants.ts)
- **Layer / Role**: Module / Helper

## Exported Types, Methods & Algorithms

### `const HTTP_STATUS` (L1)

### `const WS_CLOSE_CODE` (L53)

### `const TIME` (L59)

### `const CACHE_TTL` (L74)

### `const PAGINATION` (L88)

### `const MATH` (L94)

### `const BYTE_SIZE` (L101)

### `const BULLMQ_DEFAULTS` (L106)

### `const EMAIL_EXPIRY_MINUTES` (L115)

### `const OAUTH_BYTES` (L120)

### `const SERVER_LIMITS` (L129)

### `const CRYPTO` (L136)

### `const IS_TEST` (L146)

### `const IS_PROD` (L147)

### `const API_URLS` (L149)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- _None_

### External / Workspace Packages
- _None_

### Called By / Imported By
- [apps/akaromi/ciphers/ciphers.ctrl.ts](./apps/akaromi/ciphers/ciphers.ctrl.md) ([[apps/akaromi/ciphers/ciphers.ctrl]]) — `HTTP_STATUS`
- [apps/akaromi/encryption/encryption.ctrl.ts](./apps/akaromi/encryption/encryption.ctrl.md) ([[apps/akaromi/encryption/encryption.ctrl]]) — `HTTP_STATUS`
- [apps/akaromi/vault/vault.ctrl.ts](./apps/akaromi/vault/vault.ctrl.md) ([[apps/akaromi/vault/vault.ctrl]]) — `HTTP_STATUS`
- [apps/borealis/anime/anime.ctrl.ts](./apps/borealis/anime/anime.ctrl.md) ([[apps/borealis/anime/anime.ctrl]]) — `HTTP_STATUS`
- [apps/borealis/anime/anime.model.ts](./apps/borealis/anime/anime.model.md) ([[apps/borealis/anime/anime.model]]) — `HTTP_STATUS`
- [apps/borealis/books/books.ctrl.ts](./apps/borealis/books/books.ctrl.md) ([[apps/borealis/books/books.ctrl]]) — `HTTP_STATUS`
- [apps/borealis/books/books.model.ts](./apps/borealis/books/books.model.md) ([[apps/borealis/books/books.model]]) — `HTTP_STATUS`
- [apps/borealis/calendar/calendar.ctrl.ts](./apps/borealis/calendar/calendar.ctrl.md) ([[apps/borealis/calendar/calendar.ctrl]]) — `HTTP_STATUS`
- [apps/borealis/calendar/calendar.model.ts](./apps/borealis/calendar/calendar.model.md) ([[apps/borealis/calendar/calendar.model]]) — `HTTP_STATUS`
- [apps/borealis/calendar/calendar.serv.ts](./apps/borealis/calendar/calendar.serv.md) ([[apps/borealis/calendar/calendar.serv]]) — `CACHE_TTL`
- [apps/borealis/entities/entities.ctrl.ts](./apps/borealis/entities/entities.ctrl.md) ([[apps/borealis/entities/entities.ctrl]]) — `HTTP_STATUS`
- [apps/borealis/entities/entities.model.ts](./apps/borealis/entities/entities.model.md) ([[apps/borealis/entities/entities.model]]) — `HTTP_STATUS`
- [apps/borealis/games/games.ctrl.ts](./apps/borealis/games/games.ctrl.md) ([[apps/borealis/games/games.ctrl]]) — `HTTP_STATUS`
- [apps/borealis/games/games.model.ts](./apps/borealis/games/games.model.md) ([[apps/borealis/games/games.model]]) — `HTTP_STATUS`
- [apps/borealis/lists/lists.ctrl.ts](./apps/borealis/lists/lists.ctrl.md) ([[apps/borealis/lists/lists.ctrl]]) — `HTTP_STATUS`
- [apps/borealis/lists/lists.model.ts](./apps/borealis/lists/lists.model.md) ([[apps/borealis/lists/lists.model]]) — `HTTP_STATUS`
- [apps/borealis/lists/user-stats.serv.ts](./apps/borealis/lists/user-stats.serv.md) ([[apps/borealis/lists/user-stats.serv]]) — `CACHE_TTL`, `MATH`, `TIME`
- [apps/borealis/manga/manga.ctrl.ts](./apps/borealis/manga/manga.ctrl.md) ([[apps/borealis/manga/manga.ctrl]]) — `HTTP_STATUS`
- [apps/borealis/manga/manga.model.ts](./apps/borealis/manga/manga.model.md) ([[apps/borealis/manga/manga.model]]) — `HTTP_STATUS`
- [apps/borealis/movies/movies.ctrl.ts](./apps/borealis/movies/movies.ctrl.md) ([[apps/borealis/movies/movies.ctrl]]) — `HTTP_STATUS`
- [apps/borealis/movies/movies.model.ts](./apps/borealis/movies/movies.model.md) ([[apps/borealis/movies/movies.model]]) — `HTTP_STATUS`
- [apps/borealis/music/music.ctrl.ts](./apps/borealis/music/music.ctrl.md) ([[apps/borealis/music/music.ctrl]]) — `HTTP_STATUS`
- [apps/borealis/music/music.model.ts](./apps/borealis/music/music.model.md) ([[apps/borealis/music/music.model]]) — `HTTP_STATUS`
- [apps/borealis/other/other.ctrl.ts](./apps/borealis/other/other.ctrl.md) ([[apps/borealis/other/other.ctrl]]) — `HTTP_STATUS`
- [apps/borealis/other/other.serv.ts](./apps/borealis/other/other.serv.md) ([[apps/borealis/other/other.serv]]) — `BYTE_SIZE`
- [apps/borealis/playlists/playlists.ctrl.ts](./apps/borealis/playlists/playlists.ctrl.md) ([[apps/borealis/playlists/playlists.ctrl]]) — `HTTP_STATUS`
- [apps/borealis/playlists/playlists.model.ts](./apps/borealis/playlists/playlists.model.md) ([[apps/borealis/playlists/playlists.model]]) — `HTTP_STATUS`
- [apps/borealis/providers/anilist.provider.ts](./apps/borealis/providers/anilist.provider.md) ([[apps/borealis/providers/anilist.provider]]) — `API_URLS`, `HTTP_STATUS`
- [apps/borealis/providers/anime-mapping.provider.ts](./apps/borealis/providers/anime-mapping.provider.md) ([[apps/borealis/providers/anime-mapping.provider]]) — `API_URLS`, `CACHE_TTL`
- [apps/borealis/providers/deezer.provider.ts](./apps/borealis/providers/deezer.provider.md) ([[apps/borealis/providers/deezer.provider]]) — `API_URLS`
- [apps/borealis/providers/google-books.provider.ts](./apps/borealis/providers/google-books.provider.md) ([[apps/borealis/providers/google-books.provider]]) — `API_URLS`, `HTTP_STATUS`
- [apps/borealis/providers/igdb.provider.ts](./apps/borealis/providers/igdb.provider.md) ([[apps/borealis/providers/igdb.provider]]) — `API_URLS`, `HTTP_STATUS`
- [apps/borealis/providers/tvdb.provider.ts](./apps/borealis/providers/tvdb.provider.md) ([[apps/borealis/providers/tvdb.provider]]) — `API_URLS`, `HTTP_STATUS`
- [apps/borealis/search/external-search.serv.ts](./apps/borealis/search/external-search.serv.md) ([[apps/borealis/search/external-search.serv]]) — `CACHE_TTL`
- [apps/borealis/search/search.ctrl.ts](./apps/borealis/search/search.ctrl.md) ([[apps/borealis/search/search.ctrl]]) — `HTTP_STATUS`
- [apps/borealis/search/search.model.ts](./apps/borealis/search/search.model.md) ([[apps/borealis/search/search.model]]) — `HTTP_STATUS`
- [apps/borealis/sync/full-update.ctrl.ts](./apps/borealis/sync/full-update.ctrl.md) ([[apps/borealis/sync/full-update.ctrl]]) — `HTTP_STATUS`
- [apps/borealis/sync/media-entity.syncer.ts](./apps/borealis/sync/media-entity.syncer.md) ([[apps/borealis/sync/media-entity.syncer]]) — `API_URLS`
- [apps/borealis/sync/media-preview.syncer.ts](./apps/borealis/sync/media-preview.syncer.md) ([[apps/borealis/sync/media-preview.syncer]]) — `API_URLS`
- [apps/borealis/sync/media.queue.ts](./apps/borealis/sync/media.queue.md) ([[apps/borealis/sync/media.queue]]) — `IS_PROD`
- [apps/borealis/sync/media.wrk.ts](./apps/borealis/sync/media.wrk.md) ([[apps/borealis/sync/media.wrk]]) — `IS_PROD`
- [apps/borealis/tv/tv.ctrl.ts](./apps/borealis/tv/tv.ctrl.md) ([[apps/borealis/tv/tv.ctrl]]) — `HTTP_STATUS`
- [apps/borealis/tv/tv.model.ts](./apps/borealis/tv/tv.model.md) ([[apps/borealis/tv/tv.model]]) — `HTTP_STATUS`
- [apps/eleuthia/activity/activity.ctrl.ts](./apps/eleuthia/activity/activity.ctrl.md) ([[apps/eleuthia/activity/activity.ctrl]]) — `HTTP_STATUS`
- [apps/eleuthia/activity/activity.model.ts](./apps/eleuthia/activity/activity.model.md) ([[apps/eleuthia/activity/activity.model]]) — `HTTP_STATUS`
- [apps/eleuthia/apikeys/apikeys.ctrl.ts](./apps/eleuthia/apikeys/apikeys.ctrl.md) ([[apps/eleuthia/apikeys/apikeys.ctrl]]) — `HTTP_STATUS`
- [apps/eleuthia/apikeys/apikeys.model.ts](./apps/eleuthia/apikeys/apikeys.model.md) ([[apps/eleuthia/apikeys/apikeys.model]]) — `HTTP_STATUS`
- [apps/eleuthia/auth/auth.ctrl.ts](./apps/eleuthia/auth/auth.ctrl.md) ([[apps/eleuthia/auth/auth.ctrl]]) — `TIME`, `HTTP_STATUS`
- [apps/eleuthia/auth/auth.model.ts](./apps/eleuthia/auth/auth.model.md) ([[apps/eleuthia/auth/auth.model]]) — `HTTP_STATUS`
- [apps/eleuthia/backupcodes/backupcodes.ctrl.ts](./apps/eleuthia/backupcodes/backupcodes.ctrl.md) ([[apps/eleuthia/backupcodes/backupcodes.ctrl]]) — `TIME`, `HTTP_STATUS`
- [apps/eleuthia/backupcodes/backupcodes.model.ts](./apps/eleuthia/backupcodes/backupcodes.model.md) ([[apps/eleuthia/backupcodes/backupcodes.model]]) — `HTTP_STATUS`
- [apps/eleuthia/bookmarks/bookmarks.ctrl.ts](./apps/eleuthia/bookmarks/bookmarks.ctrl.md) ([[apps/eleuthia/bookmarks/bookmarks.ctrl]]) — `HTTP_STATUS`
- [apps/eleuthia/bookmarks/bookmarks.model.ts](./apps/eleuthia/bookmarks/bookmarks.model.md) ([[apps/eleuthia/bookmarks/bookmarks.model]]) — `HTTP_STATUS`
- [apps/eleuthia/comments/comments.ctrl.ts](./apps/eleuthia/comments/comments.ctrl.md) ([[apps/eleuthia/comments/comments.ctrl]]) — `HTTP_STATUS`
- [apps/eleuthia/comments/comments.model.ts](./apps/eleuthia/comments/comments.model.md) ([[apps/eleuthia/comments/comments.model]]) — `HTTP_STATUS`
- [apps/eleuthia/connections/connections.ctrl.ts](./apps/eleuthia/connections/connections.ctrl.md) ([[apps/eleuthia/connections/connections.ctrl]]) — `API_URLS`, `HTTP_STATUS`
- [apps/eleuthia/connections/connections.model.ts](./apps/eleuthia/connections/connections.model.md) ([[apps/eleuthia/connections/connections.model]]) — `HTTP_STATUS`
- [apps/eleuthia/connections/connections.serv.ts](./apps/eleuthia/connections/connections.serv.md) ([[apps/eleuthia/connections/connections.serv]]) — `API_URLS`
- [apps/eleuthia/constants.ts](./apps/eleuthia/constants.md) ([[apps/eleuthia/constants]]) — `TIME`
- [apps/eleuthia/email-2fa/email-2fa.ctrl.ts](./apps/eleuthia/email-2fa/email-2fa.ctrl.md) ([[apps/eleuthia/email-2fa/email-2fa.ctrl]]) — `TIME`, `HTTP_STATUS`
- [apps/eleuthia/email-2fa/email-2fa.model.ts](./apps/eleuthia/email-2fa/email-2fa.model.md) ([[apps/eleuthia/email-2fa/email-2fa.model]]) — `HTTP_STATUS`
- [apps/eleuthia/favorites/favorites.ctrl.ts](./apps/eleuthia/favorites/favorites.ctrl.md) ([[apps/eleuthia/favorites/favorites.ctrl]]) — `HTTP_STATUS`
- [apps/eleuthia/favorites/favorites.model.ts](./apps/eleuthia/favorites/favorites.model.md) ([[apps/eleuthia/favorites/favorites.model]]) — `HTTP_STATUS`
- [apps/eleuthia/friends/friends.ctrl.ts](./apps/eleuthia/friends/friends.ctrl.md) ([[apps/eleuthia/friends/friends.ctrl]]) — `HTTP_STATUS`
- [apps/eleuthia/friends/friends.model.ts](./apps/eleuthia/friends/friends.model.md) ([[apps/eleuthia/friends/friends.model]]) — `HTTP_STATUS`
- [apps/eleuthia/notifications/notifications.ctrl.ts](./apps/eleuthia/notifications/notifications.ctrl.md) ([[apps/eleuthia/notifications/notifications.ctrl]]) — `HTTP_STATUS`
- [apps/eleuthia/notifications/notifications.model.ts](./apps/eleuthia/notifications/notifications.model.md) ([[apps/eleuthia/notifications/notifications.model]]) — `HTTP_STATUS`
- [apps/eleuthia/notifications/notifications.serv.ts](./apps/eleuthia/notifications/notifications.serv.md) ([[apps/eleuthia/notifications/notifications.serv]]) — `CRYPTO`
- [apps/eleuthia/oauth/oauth-discovery.ctrl.ts](./apps/eleuthia/oauth/oauth-discovery.ctrl.md) ([[apps/eleuthia/oauth/oauth-discovery.ctrl]]) — `HTTP_STATUS`
- [apps/eleuthia/oauth/oauth.ctrl.ts](./apps/eleuthia/oauth/oauth.ctrl.md) ([[apps/eleuthia/oauth/oauth.ctrl]]) — `HTTP_STATUS`
- [apps/eleuthia/oauth/oauth.model.ts](./apps/eleuthia/oauth/oauth.model.md) ([[apps/eleuthia/oauth/oauth.model]]) — `HTTP_STATUS`
- [apps/eleuthia/passkeys/passkeys.ctrl.ts](./apps/eleuthia/passkeys/passkeys.ctrl.md) ([[apps/eleuthia/passkeys/passkeys.ctrl]]) — `TIME`, `HTTP_STATUS`
- [apps/eleuthia/passkeys/passkeys.model.ts](./apps/eleuthia/passkeys/passkeys.model.md) ([[apps/eleuthia/passkeys/passkeys.model]]) — `HTTP_STATUS`
- [apps/eleuthia/public/public.ctrl.ts](./apps/eleuthia/public/public.ctrl.md) ([[apps/eleuthia/public/public.ctrl]]) — `HTTP_STATUS`
- [apps/eleuthia/public/public.model.ts](./apps/eleuthia/public/public.model.md) ([[apps/eleuthia/public/public.model]]) — `HTTP_STATUS`
- [apps/eleuthia/public/public.serv.ts](./apps/eleuthia/public/public.serv.md) ([[apps/eleuthia/public/public.serv]]) — `HTTP_STATUS`
- [apps/eleuthia/qc/qc.ctrl.ts](./apps/eleuthia/qc/qc.ctrl.md) ([[apps/eleuthia/qc/qc.ctrl]]) — `TIME`, `HTTP_STATUS`
- [apps/eleuthia/qc/qc.model.ts](./apps/eleuthia/qc/qc.model.md) ([[apps/eleuthia/qc/qc.model]]) — `HTTP_STATUS`
- [apps/eleuthia/recommendations/recommendations.ctrl.ts](./apps/eleuthia/recommendations/recommendations.ctrl.md) ([[apps/eleuthia/recommendations/recommendations.ctrl]]) — `HTTP_STATUS`
- [apps/eleuthia/recommendations/recommendations.model.ts](./apps/eleuthia/recommendations/recommendations.model.md) ([[apps/eleuthia/recommendations/recommendations.model]]) — `HTTP_STATUS`
- [apps/eleuthia/totp/totp.ctrl.ts](./apps/eleuthia/totp/totp.ctrl.md) ([[apps/eleuthia/totp/totp.ctrl]]) — `TIME`, `HTTP_STATUS`
- [apps/eleuthia/totp/totp.model.ts](./apps/eleuthia/totp/totp.model.md) ([[apps/eleuthia/totp/totp.model]]) — `HTTP_STATUS`
- [apps/eleuthia/users/users.ctrl.ts](./apps/eleuthia/users/users.ctrl.md) ([[apps/eleuthia/users/users.ctrl]]) — `HTTP_STATUS`
- [apps/eleuthia/users/users.model.ts](./apps/eleuthia/users/users.model.md) ([[apps/eleuthia/users/users.model]]) — `HTTP_STATUS`
- [apps/eleuthia/users/users.serv.ts](./apps/eleuthia/users/users.serv.md) ([[apps/eleuthia/users/users.serv]]) — `BYTE_SIZE`
- [apps/kiroshi/history/history.ctrl.ts](./apps/kiroshi/history/history.ctrl.md) ([[apps/kiroshi/history/history.ctrl]]) — `HTTP_STATUS`
- [apps/kiroshi/search/search.ctrl.ts](./apps/kiroshi/search/search.ctrl.md) ([[apps/kiroshi/search/search.ctrl]]) — `HTTP_STATUS`
- [apps/kiroshi/search/search.serv.ts](./apps/kiroshi/search/search.serv.md) ([[apps/kiroshi/search/search.serv]]) — `API_URLS`
- [apps/kiroshi/settings/settings.ctrl.ts](./apps/kiroshi/settings/settings.ctrl.md) ([[apps/kiroshi/settings/settings.ctrl]]) — `HTTP_STATUS`
- [apps/reliquary/reliquary.ctrl.ts](./apps/reliquary/reliquary.ctrl.md) ([[apps/reliquary/reliquary.ctrl]]) — `HTTP_STATUS`
- [apps/servarr/core/servarr.ctrl.ts](./apps/servarr/core/servarr.ctrl.md) ([[apps/servarr/core/servarr.ctrl]]) — `HTTP_STATUS`
- [apps/servarr/extended/servarr-extended.ctrl.ts](./apps/servarr/extended/servarr-extended.ctrl.md) ([[apps/servarr/extended/servarr-extended.ctrl]]) — `HTTP_STATUS`
- [apps/servarr/extended/servarr-extended.serv.ts](./apps/servarr/extended/servarr-extended.serv.md) ([[apps/servarr/extended/servarr-extended.serv]]) — `HTTP_STATUS`
- [apps/tesseract/signaling/tesseract.ctrl.ts](./apps/tesseract/signaling/tesseract.ctrl.md) ([[apps/tesseract/signaling/tesseract.ctrl]]) — `HTTP_STATUS`
- [apps/tesseract/signaling/tesseract.serv.ts](./apps/tesseract/signaling/tesseract.serv.md) ([[apps/tesseract/signaling/tesseract.serv]]) — `IS_TEST`
- [core/base/base.serv.ts](./core/base/base.serv.md) ([[core/base/base.serv]]) — `PAGINATION`
- [core/bullmq/base.queue.ts](./core/bullmq/base.queue.md) ([[core/bullmq/base.queue]]) — `BULLMQ_DEFAULTS`, `TIME`
- [core/bullmq/redis.ts](./core/bullmq/redis.md) ([[core/bullmq/redis]]) — `BULLMQ_DEFAULTS`
- [core/email/email.impl.ts](./core/email/email.impl.md) ([[core/email/email.impl]]) — `EMAIL_EXPIRY_MINUTES`
- [core/email/email.serv.ts](./core/email/email.serv.md) ([[core/email/email.serv]]) — `EMAIL_EXPIRY_MINUTES`
- [core/email/email.wrk.ts](./core/email/email.wrk.md) ([[core/email/email.wrk]]) — `EMAIL_EXPIRY_MINUTES`
- [core/email/mailer.ts](./core/email/mailer.md) ([[core/email/mailer]]) — `EMAIL_EXPIRY_MINUTES`
- [core/email/templates/MfaVerificationEmail.tsx](./core/email/templates/MfaVerificationEmail.md) ([[core/email/templates/MfaVerificationEmail]]) — `EMAIL_EXPIRY_MINUTES`
- [core/email/templates/PasswordResetEmail.tsx](./core/email/templates/PasswordResetEmail.md) ([[core/email/templates/PasswordResetEmail]]) — `EMAIL_EXPIRY_MINUTES`
- [core/errors/http-errors.ts](./core/errors/http-errors.md) ([[core/errors/http-errors]]) — `HTTP_STATUS`
- [core/plugins/session.ts](./core/plugins/session.md) ([[core/plugins/session]]) — `CACHE_TTL`, `IS_TEST`, `TIME`
- [core/utils/auth-crypto.ts](./core/utils/auth-crypto.md) ([[core/utils/auth-crypto]]) — `CRYPTO`, `TIME`
- [core/utils/cache.ts](./core/utils/cache.md) ([[core/utils/cache]]) — `CACHE_TTL`, `IS_TEST`
- [core/utils/domain.ts](./core/utils/domain.md) ([[core/utils/domain]]) — `API_URLS`, `IS_PROD`
- [core/utils/network.ts](./core/utils/network.md) ([[core/utils/network]]) — `API_URLS`
- [core/utils/oauth.ts](./core/utils/oauth.md) ([[core/utils/oauth]]) — `API_URLS`, `OAUTH_BYTES`
- [core/utils/s3.ts](./core/utils/s3.md) ([[core/utils/s3]]) — `API_URLS`, `HTTP_STATUS`
- [core/ws/ws.serv.ts](./core/ws/ws.serv.md) ([[core/ws/ws.serv]]) — `IS_TEST`
- [index.ts](./index.md) ([[index]]) — `IS_TEST`
- [server.ts](./server.md) ([[server]]) — `API_URLS`, `HTTP_STATUS`, `IS_PROD`, `IS_TEST`, `SERVER_LIMITS`, `TIME`, `WS_CLOSE_CODE`
