# email.impl.ts

- **Source**: [`core/email/email.impl.ts`](../../../../../../apps/elysia/src/core/email/email.impl.ts)
- **Layer / Role**: Core Infrastructure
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

#### `sendPasswordResetEmail(email, resetUrl, expiryMinutes = EMAIL_EXPIRY_MINUTES.PASSWORD_RESET)`: `Promise<void>` (L30)
Enqueues a password reset link email job.

- **1.** `[Sequence]` Calls `addEmailJob`

#### `sendRawEmail(params)`: `Promise<void>` (L43)
Enqueues a custom HTML/text email job.

- **1.** `[Sequence]` Calls `addEmailJob`

### `const emailServ` (L52)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [constants.ts](../../constants.md) ([[constants]]) — `EMAIL_EXPIRY_MINUTES`
- [core/base/base.serv.ts](../base/base.serv.md) ([[core/base/base.serv]]) — `BaseService`
- [core/email/email.queue.ts](./email.queue.md) ([[core/email/email.queue]]) — `addEmailJob`

### External / Workspace Packages
- _None_

### Called By / Imported By
- [core/email/email.serv.ts](./email.serv.md) ([[core/email/email.serv]]) — `emailServ`
