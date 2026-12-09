# domain.ts

- **Source**: [`core/utils/domain.ts`](../../../../../../apps/elysia/src/core/utils/domain.ts)
- **Layer / Role**: Core Infrastructure

## Exported Types, Methods & Algorithms

### `function getDomainConfig` (L8)

Canonical domain, origin, and cookie configuration derived strictly from `NEXT_PUBLIC_URL`. Eliminates redundant environment variables (RP_ID, COOKIE_DOMAIN, NEXTAUTH_URL).

- **1.** `[Sequence]` Define `urlStr`
  ```typescript
  const urlStr = API_URLS.next
  ```
- **2.** `[If]` `!urlStr`
  - **2.1.** `[Error]` Throws `Error` — 'NEXT_PUBLIC_URL environment variable is required'
- **3.** `[Sequence]` Define `url`, `hostname`, `isLocalhost`
  ```typescript
  const url = new URL(urlStr)
  const hostname = url.hostname
  const isLocalhost = hostname === 'localhost' || hostname === '127.0.0.1'
  ```
- **4.** `[Sequence]` Define `rpId`
  ```typescript
  const rpId = hostname
  ```
- **5.** `[Sequence]` Define `cookieDomain`
  ```typescript
  let cookieDomain: string | undefined = undefined
  ```
- **6.** `[If]` `!isLocalhost`
  - **6.1.** `[Sequence]` Define `parts`
    ```typescript
    const parts = hostname.split('.')
    ```
  - **6.2.** `[Sequence]` Assign `cookieDomain`
    ```typescript
    cookieDomain = parts.length >= 2 ? `.${parts.slice(parts.length - 2).join(".")}` : `.${hostname}`
    ```
- **7.** `[Sequence]` Define `isSecure`
  ```typescript
  const isSecure = IS_PROD && !isLocalhost
  ```
- **8.** `[Return]` 
  ```json
  {
    "url": "<urlStr>",
    "origin": "<url.origin>",
    "hostname": "<hostname>",
    "rpId": "<rpId>",
    "cookieDomain": "<cookieDomain>",
    "isSecure": "<isSecure>"
  }
  ```

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [constants.ts](../../constants.md) ([[constants]]) — `API_URLS`, `IS_PROD`

### External / Workspace Packages
- _None_

### Called By / Imported By
- [apps/eleuthia/auth/auth.ctrl.ts](../../apps/eleuthia/auth/auth.ctrl.md) ([[apps/eleuthia/auth/auth.ctrl]]) — `getDomainConfig`
- [apps/eleuthia/auth/auth.serv.ts](../../apps/eleuthia/auth/auth.serv.md) ([[apps/eleuthia/auth/auth.serv]]) — `getDomainConfig`
- [apps/eleuthia/backupcodes/backupcodes.ctrl.ts](../../apps/eleuthia/backupcodes/backupcodes.ctrl.md) ([[apps/eleuthia/backupcodes/backupcodes.ctrl]]) — `getDomainConfig`
- [apps/eleuthia/email-2fa/email-2fa.ctrl.ts](../../apps/eleuthia/email-2fa/email-2fa.ctrl.md) ([[apps/eleuthia/email-2fa/email-2fa.ctrl]]) — `getDomainConfig`
- [apps/eleuthia/passkeys/passkeys.ctrl.ts](../../apps/eleuthia/passkeys/passkeys.ctrl.md) ([[apps/eleuthia/passkeys/passkeys.ctrl]]) — `getDomainConfig`
- [apps/eleuthia/passkeys/passkeys.serv.ts](../../apps/eleuthia/passkeys/passkeys.serv.md) ([[apps/eleuthia/passkeys/passkeys.serv]]) — `getDomainConfig`
- [apps/eleuthia/qc/qc.ctrl.ts](../../apps/eleuthia/qc/qc.ctrl.md) ([[apps/eleuthia/qc/qc.ctrl]]) — `getDomainConfig`
- [apps/eleuthia/qc/qc.serv.ts](../../apps/eleuthia/qc/qc.serv.md) ([[apps/eleuthia/qc/qc.serv]]) — `getDomainConfig`
- [apps/eleuthia/totp/totp.ctrl.ts](../../apps/eleuthia/totp/totp.ctrl.md) ([[apps/eleuthia/totp/totp.ctrl]]) — `getDomainConfig`
