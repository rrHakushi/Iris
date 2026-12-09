# auth-crypto.ts

- **Source**: [`core/utils/auth-crypto.ts`](../../../../../../apps/elysia/src/core/utils/auth-crypto.ts)
- **Layer / Role**: Core Infrastructure

## Exported Types, Methods & Algorithms

### `function hashPassword` (L11)

Standard password hashing utilizing native Bun Argon2id.

- **1.** `[Return]`  — `await Bun.password.hash(password, { algorithm: "argon2id", memoryCost: 65536, timeCost: 2, })`

### `function hashApiKey` (L22)

Hashes an API key using SHA-256 for secure database persistence and lookup.

- **1.** `[Return]`  — `createHash('sha256').update(apiKey.trim()).digest('hex')`

### `function generateBackupCodes` (L29)

Generates an array of 10 cryptographic backup recovery codes and their hashes.

- **1.** `[Sequence]` Define `plain`, `hashed`, `CHARS`, `formatBackupCode`
  ```typescript
  const plain: string[] = []
  const hashed: string[] = []
  const CHARS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
  const formatBackupCode = (raw: string): string => { const groups: string[] = [] for (let idx = 0; idx < CRYPTO.BACKUP_CODE_BYTES; idx += CRYPTO.BACKUP_CODE_GROUP_SIZE) { groups.push(raw.slice(idx, idx + CRYPTO.BACKUP_CODE_GROUP_SIZE)) } return groups.join("-") }
  ```
- **2.** `[Loop]` Loop `i < CRYPTO.BACKUP_CODE_COUNT`
  - **2.1.** `[Sequence]` Calls `randomBytes` and stores result as `bytes`
  - **2.2.** `[Sequence]` Define `code`
    ```typescript
    let code = ''
    ```
  - **2.3.** `[Loop]` Loop `b < CRYPTO.BACKUP_CODE_BYTES`
    - **2.3.1.** `[Sequence]` Assign `code`
      ```typescript
      code += CHARS[bytes[b]! % CHARS.length]
      ```
  - **2.4.** `[Sequence]` Calls `formatBackupCode` and stores result as `formatted`
- **3.** `[Return]` 
  ```json
  {
    "plain": "<plain>",
    "hashed": "<hashed>"
  }
  ```

### `function verifyBackupCode` (L63)

Verifies an entered backup code against an array of hashed backup codes. Returns the index of the matched code in `storedHashes`, or -1 if invalid.

- **1.** `[Sequence]` Define `cleanCode`
  ```typescript
  const cleanCode = inputCode.trim().toUpperCase()
  ```
- **2.** `[Sequence]` Calls `cleanCode.replaceAll` and stores result as `cleanNoDash`
- **3.** `[Sequence]` Define `reconstructedDash`
  ```typescript
  let reconstructedDash = cleanCode
  ```
- **4.** `[If]` `cleanNoDash.length === CRYPTO.BACKUP_CODE_BYTES`
  - **4.1.** `[Sequence]` Define `groups`
    ```typescript
    const groups: string[] = []
    ```
  - **4.2.** `[Loop]` Loop `idx < CRYPTO.BACKUP_CODE_BYTES`
  - **4.3.** `[Sequence]` Assign `reconstructedDash`
    ```typescript
    reconstructedDash = groups.join("-")
    ```
- **5.** `[Loop]` Loop `i < storedHashes.length`
  - **5.1.** `[Sequence]` Define `storedHash`
    ```typescript
    const storedHash = storedHashes[i]
    ```
  - **5.2.** `[If]` `!storedHash`
  - **5.3.** `[If]` `await verifyPassword(cleanCode, storedHash) || await verifyPassword(cleanNoDash, storedHash) || await verifyPassword(reconstructedDash, storedHash)`
    - **5.3.1.** `[Return]`  — `i`
- **6.** `[Return]`  — `-1`

### `function encryptSecret` (L112)

Encrypts sensitive credentials (such as TOTP base32 secrets) using AES-256-GCM with HKDF key separation (`enc:v2:`).

- **1.** `[Sequence]` Calls `getHkdfEncryptionKey` and stores result as `key`
- **2.** `[Sequence]` Calls `randomBytes` and stores result as `iv`
- **3.** `[Sequence]` Calls `createCipheriv` and stores result as `cipher`
- **4.** `[Sequence]` Calls `Buffer.concat` and stores result as `encrypted`
- **5.** `[Sequence]` Calls `cipher.getAuthTag` and stores result as `authTag`
- **6.** `[Return]`  — ``enc:v2:${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}``

### `function decryptSecret` (L128)

Decrypts data encrypted with `encryptSecret` (supports both `enc:v2:` HKDF and legacy v1 `iv:tag:ct`).

- **1.** `[If]` `serialized.startsWith('enc:v2:')`
  - **1.1.** `[Sequence]` Define `prefix`, `parts`
    ```typescript
    const prefix = 'enc:v2:'
    const parts = serialized.slice(prefix.length).split(':')
    ```
  - **1.2.** `[If]` `parts.length !== CRYPTO.CIPHER_V2_PARTS || !parts[0] || !parts[1] || !parts[2]`
    - **1.2.1.** `[Error]` Throws `Error` — 'Malformed encrypted v2 secret payload'
  - **1.3.** `[Sequence]` Define `[ivHex, authTagHex, encryptedHex]`
    ```typescript
    const [ivHex, authTagHex, encryptedHex] = parts as [string, string, string]
    ```
  - **1.4.** `[Sequence]` Calls `createDecipheriv` and stores result as `decipher`
  - **1.5.** `[Sequence]` Calls `decipher.setAuthTag`
  - **1.6.** `[Return]`  — `Buffer.concat([decipher.update(Buffer.from(encryptedHex, "hex")), decipher.final()]).toString('utf8')`
- **2.** `[If]` `!serialized.includes(':')`
  - **2.1.** `[Return]`  — `serialized`
- **3.** `[Sequence]` Define `[ivHex, authTagHex, encryptedHex]`
  ```typescript
  const [ivHex, authTagHex, encryptedHex] = serialized.split(':')
  ```
- **4.** `[If]` `!ivHex || !authTagHex || !encryptedHex`
  - **4.1.** `[Error]` Throws `Error` — 'Malformed legacy encrypted secret payload'
- **5.** `[Sequence]` Calls `getLegacyEncryptionKey` and stores result as `key`
- **6.** `[Sequence]` Calls `Buffer.from` and stores result as `iv`
- **7.** `[Sequence]` Calls `Buffer.from` and stores result as `authTag`
- **8.** `[Sequence]` Calls `Buffer.from` and stores result as `encrypted`
- **9.** `[Sequence]` Calls `createDecipheriv` and stores result as `decipher`
- **10.** `[Sequence]` Calls `decipher.setAuthTag`
- **11.** `[Sequence]` Calls `Buffer.concat` and stores result as `decrypted`
- **12.** `[Return]`  — `decrypted.toString('utf8')`

### `function verifyPassword` (L168)

Password verification utilizing native Bun.password.

- **1.** `[If]` `!password || !storedHash`
  - **1.1.** `[Return]`  — `false`
- **2.** `[Try]` Try block
  - **2.1.** `[Return]`  — `await Bun.password.verify(password, storedHash)`
- **3.** `[Catch]` Catch (`err`)
  - **3.1.** `[Return]`  — `false`

### `interface UserSessionTokenData` (L180)

### `interface ApiKeyTokenData` (L188)

### `function getJwtHelper` (L215)

Returns a cached @elysia/jwt helper bound to the active JWT_SECRET. Caches by secret value so production reuses one instance while tests that rotate Bun.env.JWT_SECRET pick up the new secret cleanly.

- **1.** `[Sequence]` Define `secret`
  ```typescript
  const secret = Bun.env.JWT_SECRET
  ```
- **2.** `[If]` `!secret`
  - **2.1.** `[Error]` Throws `Error` — 'JWT_SECRET environment variable is required'
- **3.** `[Sequence]` Calls `jwtHelperCache.get` and stores result as `helper`
- **4.** `[If]` `!helper`
  - **4.1.** `[Sequence]` Define `plugin`, `resolved`
    ```typescript
    const plugin = createJwtPlugin(secret) as unknown as { "~ext"?: { decorator?: { jwt?: JwtHelper } } decorator?: { jwt?: JwtHelper } }
    const resolved = plugin["~ext"]?.decorator?.jwt ?? plugin.decorator?.jwt
    ```
  - **4.2.** `[If]` `!resolved`
    - **4.2.1.** `[Error]` Throws `Error` — 'Failed to initialize @elysia/jwt helper'
  - **4.3.** `[Sequence]` Assign `helper`
    ```typescript
    helper = resolved
    ```
  - **4.4.** `[Sequence]` Calls `jwtHelperCache.set`
- **5.** `[Return]`  — `helper`

### `type JwtPayloadRecord` (L240)

Signs an arbitrary JWT payload using @elysia/jwt.

### `function signJwtToken` (L242)

- **1.** `[Sequence]` Calls `getJwtHelper` and stores result as `jwtHelper`
- **2.** `[Return]`  — `await jwtHelper.sign(exp !== undefined ? { ...payload, exp } : payload)`

### `function verifyJwtToken` (L250)

Verifies a JWT token using @elysia/jwt, returning its payload or false.

- **1.** `[If]` `!token`
  - **1.1.** `[Return]`  — `false`
- **2.** `[Sequence]` Calls `getJwtHelper` and stores result as `jwtHelper`
- **3.** `[Return]`  — `(await jwtHelper.verify(token)) as Record<string, unknown> | false`

### `function signUserJwt` (L259)

Signs a standard JWT session token using @elysia/jwt (HS256).

- **1.** `[Sequence]` Define `pwdChangedSeconds`
  ```typescript
  const pwdChangedSeconds = user.passwordChangedAt ? Math.floor(user.passwordChangedAt.getTime() / TIME.MS_PER_SECOND) : null
  ```
- **2.** `[Return]`  — `await signJwtToken({ id: user.id, username: user.username, email: user.email ?? "", passwordChangedAt: pwdChangedSeconds, permissions: user.permissions ?? [], })`

### `function signApiKeyJwt` (L274)

Signs an API key JWT token using @elysia/jwt (HS256).

- **1.** `[Sequence]` Define `expSeconds`
  ```typescript
  const expSeconds = data.expiresAt ? Math.floor(data.expiresAt.getTime() / TIME.MS_PER_SECOND) : "3650d"
  ```
- **2.** `[Return]`  — `await signJwtToken({ type: "apikey", keyId: data.keyId, id: data.id, username: data.username, email: data.email ?? "", permissions: data.permissions ?? [], ..., expSeconds)`

### `function encryptPrivateKey` (L294)

Encrypts a private key using AES-256-GCM with a key derived from the user's password via scrypt.

- **1.** `[Sequence]` Calls `randomBytes` and stores result as `salt`
- **2.** `[Sequence]` Define `key`
  ```typescript
  const key = (await scryptAsync(password, salt, CRYPTO.AES_KEY_BYTES)) as Buffer
  ```
- **3.** `[Sequence]` Calls `randomBytes` and stores result as `iv`
- **4.** `[Sequence]` Calls `createCipheriv` and stores result as `cipher`
- **5.** `[Sequence]` Define `secretBuffer`
  ```typescript
  const secretBuffer = typeof secretKey === "string" ? Buffer.from(secretKey, "utf8") : Buffer.from(secretKey)
  ```
- **6.** `[Sequence]` Calls `Buffer.concat` and stores result as `encrypted`
- **7.** `[Sequence]` Calls `cipher.getAuthTag` and stores result as `authTag`
- **8.** `[Return]`  — ``${salt.toString("hex")}:${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}``

### `function decryptPrivateKey` (L310)

Decrypts a private key previously encrypted with `encryptPrivateKey`.

- **1.** `[Sequence]` Define `[saltHex, ivHex, authTagHex, encryptedHex]`
  ```typescript
  const [saltHex, ivHex, authTagHex, encryptedHex] = encryptedPayload.split(':')
  ```
- **2.** `[If]` `!saltHex || !ivHex || !authTagHex || !encryptedHex`
  - **2.1.** `[Error]` Throws `Error` — 'Invalid encrypted private key format.'
- **3.** `[Sequence]` Calls `Buffer.from` and stores result as `salt`
- **4.** `[Sequence]` Calls `Buffer.from` and stores result as `iv`
- **5.** `[Sequence]` Calls `Buffer.from` and stores result as `authTag`
- **6.** `[Sequence]` Calls `Buffer.from` and stores result as `encrypted`
- **7.** `[Sequence]` Define `key`
  ```typescript
  const key = (await scryptAsync(password, salt, CRYPTO.AES_KEY_BYTES)) as Buffer
  ```
- **8.** `[Sequence]` Calls `createDecipheriv` and stores result as `decipher`
- **9.** `[Sequence]` Calls `decipher.setAuthTag`
- **10.** `[Sequence]` Calls `Buffer.concat` and stores result as `decrypted`
- **11.** `[Return]`  — `decrypted.toString('utf8')`

### `function generateUserKeypair` (L334)

Generates a standard RSA-OAEP 2048-bit keypair and encrypts the private key with the user's password using AES-256-GCM.

- **1.** `[Sequence]` Calls `generateKeyPairSync` and stores result as `{ publicKey, privateKey }`
- **2.** `[Sequence]` Calls `encryptPrivateKey` and stores result as `encryptedPrivateKey`
- **3.** `[Return]` 
  ```json
  {
    "publicKey": "<publicKey>",
    "encryptedPrivateKey": "<encryptedPrivateKey>"
  }
  ```

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [constants.ts](../../constants.md) ([[constants]]) — `CRYPTO`, `TIME`

### External / Workspace Packages
- `node:crypto` — `createCipheriv`, `createDecipheriv`, `createHash`, `generateKeyPairSync`, `hkdfSync`, `randomBytes`, `scrypt`
- `node:util` — `promisify`
- `@elysia/jwt` — `jwt`

### Called By / Imported By
- [apps/borealis/lists/lists.serv.ts](../../apps/borealis/lists/lists.serv.md) ([[apps/borealis/lists/lists.serv]]) — `hashPassword`
- [apps/eleuthia/_shared/base-mfa.serv.ts](../../apps/eleuthia/_shared/base-mfa.serv.md) ([[apps/eleuthia/_shared/base-mfa.serv]]) — `signUserJwt`
- [apps/eleuthia/apikeys/apikeys.serv.ts](../../apps/eleuthia/apikeys/apikeys.serv.md) ([[apps/eleuthia/apikeys/apikeys.serv]]) — `hashApiKey`, `signApiKeyJwt`
- [apps/eleuthia/auth/auth.serv.ts](../../apps/eleuthia/auth/auth.serv.md) ([[apps/eleuthia/auth/auth.serv]]) — `hashPassword`, `verifyPassword`, `signUserJwt`, `generateUserKeypair`, `encryptPrivateKey`, `decryptPrivateKey`
- [apps/eleuthia/backupcodes/backupcodes.serv.ts](../../apps/eleuthia/backupcodes/backupcodes.serv.md) ([[apps/eleuthia/backupcodes/backupcodes.serv]]) — `generateBackupCodes`, `verifyBackupCode`
- [apps/eleuthia/email-2fa/email-2fa.serv.ts](../../apps/eleuthia/email-2fa/email-2fa.serv.md) ([[apps/eleuthia/email-2fa/email-2fa.serv]]) — `verifyPassword`, `generateBackupCodes`, `decryptSecret`, `verifyBackupCode`
- [apps/eleuthia/passkeys/passkeys.serv.ts](../../apps/eleuthia/passkeys/passkeys.serv.md) ([[apps/eleuthia/passkeys/passkeys.serv]]) — `generateBackupCodes`
- [apps/eleuthia/qc/qc.serv.ts](../../apps/eleuthia/qc/qc.serv.md) ([[apps/eleuthia/qc/qc.serv]]) — `signUserJwt`
- [apps/eleuthia/totp/totp.serv.ts](../../apps/eleuthia/totp/totp.serv.md) ([[apps/eleuthia/totp/totp.serv]]) — `encryptSecret`, `decryptSecret`, `verifyPassword`, `generateBackupCodes`
- [core/plugins/session.ts](../plugins/session.md) ([[core/plugins/session]]) — `hashApiKey`, `verifyJwtToken`
- [core/ws/ws.serv.ts](../ws/ws.serv.md) ([[core/ws/ws.serv]]) — `verifyJwtToken`
