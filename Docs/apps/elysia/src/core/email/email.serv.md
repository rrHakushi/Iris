# email.serv.ts

- **Source**: [`core/email/email.serv.ts`](../../../../../../apps/elysia/src/core/email/email.serv.ts)
- **Layer / Role**: Service (Business Logic)
- **Inheritance**: `EmailServiceImpl extends BaseService`

## Exported Types, Methods & Algorithms

### `class EmailServiceImpl` extends `BaseService` (L9)

Application service for queuing transactional emails (MFA codes, password resets, raw emails). Worker lifecycle is managed exclusively by cluster primary (`src/index.ts`), never on module import.

#### `constructor()` (L10)
Application service for queuing transactional emails (MFA codes, password resets, raw emails). Worker lifecycle is managed exclusively by cluster primary (`src/index.ts`), never on module import.

- _No executable statements_

#### `sendMfaCodeEmail(email, code, expiryMinutes = EMAIL_EXPIRY_MINUTES.MFA)`: `Promise<void>` (L17)
Enqueues an MFA verification email job.

- **1.** `[Sequence]` Calls `addEmailJob`

#### `sendPasswordResetEmail(email, resetUrl, expiryMinutes = EMAIL_EXPIRY_MINUTES.PASSWORD_RESET)`: `Promise<void>` (L34)
Enqueues a password reset link email job.

- **1.** `[Sequence]` Calls `addEmailJob`

#### `sendRawEmail(params)`: `Promise<void>` (L51)
Enqueues a custom HTML/text email job.

- **1.** `[Sequence]` Calls `addEmailJob`

### `const emailServ` (L65)

### `class EmailService` (L70)

Static compatibility facade preserving existing callers (`EmailService.send*`).

#### `sendMfaCodeEmail(email, code, expiryMinutes = EMAIL_EXPIRY_MINUTES.MFA)`: `Promise<void>` (L71)
Static compatibility facade preserving existing callers (`EmailService.send*`).

- **1.** `[Return]`  — `await emailServ.sendMfaCodeEmail(email, code, expiryMinutes)`

#### `sendMfaVerificationEmail(email, code, expiryMinutes = EMAIL_EXPIRY_MINUTES.MFA)`: `Promise<void>` (L79)

- **1.** `[Return]`  — `await emailServ.sendMfaCodeEmail(email, code, expiryMinutes)`

#### `sendPasswordResetEmail(email, resetUrl, expiryMinutes = EMAIL_EXPIRY_MINUTES.PASSWORD_RESET)`: `Promise<void>` (L87)

- **1.** `[Return]`  — `await emailServ.sendPasswordResetEmail(email, resetUrl, expiryMinutes)`

#### `sendRawEmail(params)`: `Promise<void>` (L99)

- **1.** `[Return]`  — `await emailServ.sendRawEmail(params)`

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [constants.ts](../../constants.md) ([[constants]]) — `EMAIL_EXPIRY_MINUTES`
- [core/base/base.serv.ts](../base/base.serv.md) ([[core/base/base.serv]]) — `BaseService`
- [core/email/email.queue.ts](./email.queue.md) ([[core/email/email.queue]]) — `addEmailJob`

### External / Workspace Packages
- _None_

### Called By / Imported By
- [apps/eleuthia/auth/auth.serv.ts](../../apps/eleuthia/auth/auth.serv.md) ([[apps/eleuthia/auth/auth.serv]]) — `EmailService`
- [apps/eleuthia/email-2fa/email-2fa.serv.ts](../../apps/eleuthia/email-2fa/email-2fa.serv.md) ([[apps/eleuthia/email-2fa/email-2fa.serv]]) — `EmailService`
