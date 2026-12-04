# email.serv.ts

- **Source**: [`core/email/email.serv.ts`](../../../../../../apps/elysia/src/core/email/email.serv.ts)
- **Layer / Role**: Service (Business Logic)

## Exported Types, Methods & Algorithms

### `class EmailService` (L8)

Static compatibility facade preserving existing callers (`EmailService.send*`).

#### `sendMfaCodeEmail(email, code, expiryMinutes = EMAIL_EXPIRY_MINUTES.MFA)`: `Promise<void>` (L9)
Static compatibility facade preserving existing callers (`EmailService.send*`).

- **1.** `[Return]`  — `await emailServ.sendMfaCodeEmail(email, code, expiryMinutes)`

#### `sendMfaVerificationEmail(email, code, expiryMinutes = EMAIL_EXPIRY_MINUTES.MFA)`: `Promise<void>` (L13)

- **1.** `[Return]`  — `await emailServ.sendMfaCodeEmail(email, code, expiryMinutes)`

#### `sendPasswordResetEmail(email, resetUrl, expiryMinutes = EMAIL_EXPIRY_MINUTES.PASSWORD_RESET)`: `Promise<void>` (L17)

- **1.** `[Return]`  — `await emailServ.sendPasswordResetEmail(email, resetUrl, expiryMinutes)`

#### `sendRawEmail(params)`: `Promise<void>` (L21)

- **1.** `[Return]`  — `await emailServ.sendRawEmail(params)`

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [constants.ts](../../constants.md) ([[constants]]) — `EMAIL_EXPIRY_MINUTES`
- [core/email/email.impl.ts](./email.impl.md) ([[core/email/email.impl]]) — `emailServ`

### External / Workspace Packages
- _None_

### Called By / Imported By
- [apps/eleuthia/auth/auth.serv.ts](../../apps/eleuthia/auth/auth.serv.md) ([[apps/eleuthia/auth/auth.serv]]) — `EmailService`
- [apps/eleuthia/email-2fa/email-2fa.serv.ts](../../apps/eleuthia/email-2fa/email-2fa.serv.md) ([[apps/eleuthia/email-2fa/email-2fa.serv]]) — `EmailService`
