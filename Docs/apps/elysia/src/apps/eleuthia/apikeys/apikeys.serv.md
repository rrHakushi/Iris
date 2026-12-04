# apikeys.serv.ts

- **Source**: [`apps/eleuthia/apikeys/apikeys.serv.ts`](../../../../../../../apps/elysia/src/apps/eleuthia/apikeys/apikeys.serv.ts)
- **Layer / Role**: Service (Business Logic)
- **Inheritance**: `EleuthiaApiKeysServ extends BaseService`

## Exported Types, Methods & Algorithms

### `class EleuthiaApiKeysServ` extends `BaseService` (L30)

#### `listKeys(userId, query = {})` (L34)
List API keys for the authenticated user with pagination (10 per page default).

- **1.** `[Sequence]` Calls `Math.max` and stores result as `page`
- **2.** `[Sequence]` Calls `Math.max` and stores result as `limit`
- **3.** `[Sequence]` Define `skip`
  ```typescript
  const skip = page - 1 * limit
  ```
- **4.** `[Sequence]` Database `all` on `ApiKey` and stores it as `[total, keys]`
- **5.** `[Return]` 
  ```json
  {
    "success": true,
    "total": "<total>",
    "page": "<page>",
    "limit": "<limit>",
    "apiKeys": "<keys.map(serializeApiKey)>"
  }
  ```

#### `createKey(userId, body)` (L61)
Create a new JWT-signed API key for the user. Stores SHA-256 hash & prefix in PostgreSQL and returns the signed JWT once.

- **1.** `[Sequence]` Define `rawName`
  ```typescript
  const rawName = body.name || ''.trim()
  ```
- **2.** `[If]` `!rawName`
  - **2.1.** `[Error]` Throws `BadRequest` (HTTP 400) — 'API key name cannot be empty or contain only whitespace.'
- **3.** `[Sequence]` Database `first` on `User` and stores it as `user`
- **4.** `[If]` `!user`
  - **4.1.** `[Error]` Throws `NotFound` (HTTP 404) — `User account '${userId}' was not found.`
- **5.** `[Sequence]` Define `expiresAt`
  ```typescript
  let expiresAt: Date | null = null
  ```
- **6.** `[If]` `typeofbody.expirationDays === 'number' && body.expirationDays > 0`
  - **6.1.** `[Sequence]` Assign `expiresAt`
    ```typescript
    expiresAt = new Date(Date.now() + body.expirationDays * TIME.MS_PER_DAY)
    ```
- **7.** `[Sequence]` Define `placeholderHash`
  ```typescript
  const placeholderHash = randomBytes(ELEUTHIA_API_KEY.SECRET_BYTES).toString('hex')
  ```
- **8.** `[Sequence]` Database `create` on `ApiKey` and stores it as `created`
- **9.** `[Sequence]` Calls `signApiKeyJwt` and stores result as `rawKey`
- **10.** `[Sequence]` Define `prefix`
  ```typescript
  const prefix = rawKey.slice(0, ELEUTHIA_API_KEY.PREFIX_LENGTH)
  ```
- **11.** `[Sequence]` Calls `hashApiKey` and stores result as `hash`
- **12.** `[Sequence]` Database `update` on `ApiKey` and stores it as `updated`
- **13.** `[Return]` 
  ```json
  {
    "success": true,
    "rawKey": "<rawKey>",
    "apiKey": "<serializeApiKey(updated ?? { ...created, prefix, hash })>"
  }
  ```

#### `updateKey(userId, keyId, body)` (L112)
Update display name of an existing API key.

- **1.** `[Sequence]` Define `rawName`
  ```typescript
  const rawName = body.name || ''.trim()
  ```
- **2.** `[If]` `!rawName`
  - **2.1.** `[Error]` Throws `BadRequest` (HTTP 400) — 'API key name cannot be empty or contain only whitespace.'
- **3.** `[Sequence]` Database `first` on `ApiKey` and stores it as `existing`
- **4.** `[If]` `!existing`
  - **4.1.** `[Error]` Throws `NotFound` (HTTP 404) — `API key with ID '${keyId}' was not found.`
- **5.** `[Sequence]` Database `update` on `ApiKey` and stores it as `updated`
- **6.** `[If]` `!updated`
  - **6.1.** `[Error]` Throws `NotFound` (HTTP 404) — `API key with ID '${keyId}' was not found.`
- **7.** `[Return]` 
  ```json
  {
    "success": true,
    "apiKey": "<serializeApiKey(updated)>"
  }
  ```

#### `deleteKey(userId, keyId)` (L144)
Delete an existing API key.

- **1.** `[Sequence]` Database `first` on `ApiKey` and stores it as `existing`
- **2.** `[If]` `!existing`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `API key with ID '${keyId}' was not found.`
- **3.** `[Sequence]` Database `delete` on `ApiKey`
- **4.** `[Sequence]` Calls `invalidateApiKeyCache`
- **5.** `[Return]` 
  ```json
  {
    "success": true,
    "message": "<`API key '${keyId}' was deleted successfully.`>"
  }
  ```

#### `regenerateKey(userId, keyId)` (L168)
Regenerate a JWT-signed API key token. Signs a fresh JWT, updates database hash and prefix, clears lastUsedAt, and invalidates cache.

- **1.** `[Sequence]` Database `first` on `ApiKey` and stores it as `existing`
- **2.** `[If]` `!existing`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `API key with ID '${keyId}' was not found.`
- **3.** `[Sequence]` Database `first` on `User` and stores it as `user`
- **4.** `[If]` `!user`
  - **4.1.** `[Error]` Throws `NotFound` (HTTP 404) — `User account '${userId}' was not found.`
- **5.** `[Sequence]` Calls `signApiKeyJwt` and stores result as `rawKey`
- **6.** `[Sequence]` Define `prefix`
  ```typescript
  const prefix = rawKey.slice(0, ELEUTHIA_API_KEY.PREFIX_LENGTH)
  ```
- **7.** `[Sequence]` Calls `hashApiKey` and stores result as `hash`
- **8.** `[Sequence]` Database `update` on `ApiKey` and stores it as `updated`
- **9.** `[If]` `!updated`
  - **9.1.** `[Error]` Throws `NotFound` (HTTP 404) — `API key with ID '${keyId}' was not found.`
- **10.** `[Sequence]` Calls `invalidateApiKeyCache`
- **11.** `[Return]` 
  ```json
  {
    "success": true,
    "rawKey": "<rawKey>",
    "apiKey": "<serializeApiKey(updated)>"
  }
  ```

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [apps/eleuthia/constants.ts](../constants.md) ([[apps/eleuthia/constants]]) — `TIME`, `ELEUTHIA_API_KEY`, `ELEUTHIA_LIMITS`, `PAGINATION`
- [core/base/base.serv.ts](../../../core/base/base.serv.md) ([[core/base/base.serv]]) — `BaseService`
- [core/utils/auth-crypto.ts](../../../core/utils/auth-crypto.md) ([[core/utils/auth-crypto]]) — `hashApiKey`, `signApiKeyJwt`
- [core/plugins/session.ts](../../../core/plugins/session.md) ([[core/plugins/session]]) — `invalidateApiKeyCache`
- [core/errors/http-errors.ts](../../../core/errors/http-errors.md) ([[core/errors/http-errors]]) — `BadRequest`, `NotFound`
- `apps/eleuthia/apikeys/apikeys.model.ts` — `EleuthiaApiKeysModel`

### External / Workspace Packages
- `node:crypto` — `randomBytes`
- `@NamelessLiberty/db` — `prisma`, `countOf`, `toDate`

### Called By / Imported By
- [apps/eleuthia/apikeys/apikeys.ctrl.ts](./apikeys.ctrl.md) ([[apps/eleuthia/apikeys/apikeys.ctrl]]) — `EleuthiaApiKeysServ`
