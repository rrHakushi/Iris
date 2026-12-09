# constants.ts

- **Source**: [`apps/eleuthia/constants.ts`](../../../../../../apps/elysia/src/apps/eleuthia/constants.ts)
- **Layer / Role**: Module / Helper

## Exported Types, Methods & Algorithms

### `const ELEUTHIA_SESSION` (L5)

### `const ELEUTHIA_API_KEY` (L11)

### `const ELEUTHIA_LIMITS` (L18)

### `const IMAGE_MAGIC` (L28)

### `const MEDIA_MILESTONES` (L40)

### `const MEDIA_BADGE_MAP` (L42)

### `const CUSTOM_LIST_MILESTONES` (L52)

### `const CUSTOM_LIST_BADGE_IDS` (L53)

### `const COMPLETED_MILESTONE_THRESHOLDS` (L55)

### `const ELEUTHIA_MFA` (L57)

### `const ELEUTHIA_QC` (L67)

### `const ELEUTHIA_OAUTH` (L73)

### `const ELEUTHIA_AUTH` (L85)

### `const ELEUTHIA_NOTIFICATIONS` (L92)

### `const ELEUTHIA_SYNC` (L99)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [constants.ts](../../constants.md) ([[constants]]) — `TIME`

### External / Workspace Packages
- _None_

### Called By / Imported By
- [apps/eleuthia/_shared/base-mfa.serv.ts](./_shared/base-mfa.serv.md) ([[apps/eleuthia/_shared/base-mfa.serv]]) — `CACHE_TTL`, `ELEUTHIA_MFA`
- [apps/eleuthia/activity/activity.serv.ts](./activity/activity.serv.md) ([[apps/eleuthia/activity/activity.serv]]) — `COMPLETED_MILESTONE_THRESHOLDS`, `ELEUTHIA_LIMITS`, `MATH`, `PAGINATION`, `TIME`
- [apps/eleuthia/apikeys/apikeys.serv.ts](./apikeys/apikeys.serv.md) ([[apps/eleuthia/apikeys/apikeys.serv]]) — `TIME`, `ELEUTHIA_API_KEY`, `ELEUTHIA_LIMITS`, `PAGINATION`
- [apps/eleuthia/auth/auth.serv.ts](./auth/auth.serv.md) ([[apps/eleuthia/auth/auth.serv]]) — `CACHE_TTL`, `TIME`, `ELEUTHIA_AUTH`, `ELEUTHIA_OAUTH`
- [apps/eleuthia/backupcodes/backupcodes.serv.ts](./backupcodes/backupcodes.serv.md) ([[apps/eleuthia/backupcodes/backupcodes.serv]]) — `CACHE_TTL`, `ELEUTHIA_MFA`, `TIME`
- [apps/eleuthia/bookmarks/bookmarks.serv.ts](./bookmarks/bookmarks.serv.md) ([[apps/eleuthia/bookmarks/bookmarks.serv]]) — `ELEUTHIA_LIMITS`
- [apps/eleuthia/comments/comments.serv.ts](./comments/comments.serv.md) ([[apps/eleuthia/comments/comments.serv]]) — `ELEUTHIA_LIMITS`
- [apps/eleuthia/connections/connection-sync.wrk.ts](./connections/connection-sync.wrk.md) ([[apps/eleuthia/connections/connection-sync.wrk]]) — `ELEUTHIA_SYNC`, `HTTP_STATUS`, `TIME`, `ELEUTHIA_MFA`
- [apps/eleuthia/connections/connections.serv.ts](./connections/connections.serv.md) ([[apps/eleuthia/connections/connections.serv]]) — `ELEUTHIA_AUTH`, `ELEUTHIA_LIMITS`
- [apps/eleuthia/email-2fa/email-2fa.serv.ts](./email-2fa/email-2fa.serv.md) ([[apps/eleuthia/email-2fa/email-2fa.serv]]) — `CACHE_TTL`, `ELEUTHIA_MFA`, `TIME`
- [apps/eleuthia/friends/friends.serv.ts](./friends/friends.serv.md) ([[apps/eleuthia/friends/friends.serv]]) — `ELEUTHIA_LIMITS`
- [apps/eleuthia/notifications/notifications.serv.ts](./notifications/notifications.serv.md) ([[apps/eleuthia/notifications/notifications.serv]]) — `ELEUTHIA_NOTIFICATIONS`, `ELEUTHIA_LIMITS`
- [apps/eleuthia/oauth/oauth.serv.ts](./oauth/oauth.serv.md) ([[apps/eleuthia/oauth/oauth.serv]]) — `ELEUTHIA_OAUTH`, `TIME`
- [apps/eleuthia/passkeys/passkeys.serv.ts](./passkeys/passkeys.serv.md) ([[apps/eleuthia/passkeys/passkeys.serv]]) — `CACHE_TTL`, `TIME`, `ELEUTHIA_LIMITS`, `PAGINATION`
- [apps/eleuthia/qc/qc.serv.ts](./qc/qc.serv.md) ([[apps/eleuthia/qc/qc.serv]]) — `CACHE_TTL`, `ELEUTHIA_QC`, `TIME`
- [apps/eleuthia/recommendations/recommendations.serv.ts](./recommendations/recommendations.serv.md) ([[apps/eleuthia/recommendations/recommendations.serv]]) — `ELEUTHIA_LIMITS`
- [apps/eleuthia/totp/totp.serv.ts](./totp/totp.serv.md) ([[apps/eleuthia/totp/totp.serv]]) — `CACHE_TTL`, `ELEUTHIA_MFA`, `TIME`
- [apps/eleuthia/users/users.serv.ts](./users/users.serv.md) ([[apps/eleuthia/users/users.serv]]) — `CUSTOM_LIST_BADGE_IDS`, `CUSTOM_LIST_MILESTONES`, `IMAGE_MAGIC`, `MEDIA_BADGE_MAP`, `MEDIA_MILESTONES`, `ELEUTHIA_LIMITS`
