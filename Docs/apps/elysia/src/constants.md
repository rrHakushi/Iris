# constants.ts

- **Source**: [`constants.ts`](../../../../apps/elysia/src/constants.ts)
- **Layer / Role**: Module / Helper

## Exported Types, Methods & Algorithms

### `const HTTP_STATUS` (L1)

### `const WS_CLOSE_CODE` (L53)

### `const TIME` (L59)

### `const PAGINATION` (L74)

### `const MATH` (L80)

### `const BYTE_SIZE` (L87)

### `const BULLMQ_DEFAULTS` (L92)

### `const EMAIL_EXPIRY_MINUTES` (L101)

### `const OAUTH_BYTES` (L106)

### `const SERVER_LIMITS` (L112)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- _None_

### External / Workspace Packages
- _None_

### Called By / Imported By
- [apps/eleuthia/constants.ts](./apps/eleuthia/constants.md) ([[apps/eleuthia/constants]]) — `TIME`
- [core/base/base.serv.ts](./core/base/base.serv.md) ([[core/base/base.serv]]) — `PAGINATION`
- [core/bullmq/base.queue.ts](./core/bullmq/base.queue.md) ([[core/bullmq/base.queue]]) — `BULLMQ_DEFAULTS`, `TIME`
- [core/bullmq/redis.ts](./core/bullmq/redis.md) ([[core/bullmq/redis]]) — `BULLMQ_DEFAULTS`
- [core/email/email.serv.ts](./core/email/email.serv.md) ([[core/email/email.serv]]) — `EMAIL_EXPIRY_MINUTES`
- [core/email/email.wrk.ts](./core/email/email.wrk.md) ([[core/email/email.wrk]]) — `EMAIL_EXPIRY_MINUTES`
- [core/email/mailer.ts](./core/email/mailer.md) ([[core/email/mailer]]) — `EMAIL_EXPIRY_MINUTES`
- [core/email/templates/MfaVerificationEmail.tsx](./core/email/templates/MfaVerificationEmail.md) ([[core/email/templates/MfaVerificationEmail]]) — `EMAIL_EXPIRY_MINUTES`
- [core/email/templates/PasswordResetEmail.tsx](./core/email/templates/PasswordResetEmail.md) ([[core/email/templates/PasswordResetEmail]]) — `EMAIL_EXPIRY_MINUTES`
- [core/plugins/session.ts](./core/plugins/session.md) ([[core/plugins/session]]) — `TIME`
- [server.ts](./server.md) ([[server]]) — `HTTP_STATUS`, `SERVER_LIMITS`, `TIME`, `WS_CLOSE_CODE`
