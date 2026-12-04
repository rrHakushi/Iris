# oauth.serv.ts

- **Source**: [`apps/eleuthia/oauth/oauth.serv.ts`](../../../../../../../apps/elysia/src/apps/eleuthia/oauth/oauth.serv.ts)
- **Layer / Role**: Service (Business Logic)
- **Inheritance**: `EleuthiaOAuthServ extends BaseService`

## Exported Types, Methods & Algorithms

### `class EleuthiaOAuthServ` extends `BaseService` (L22)

#### `getOpenIdConfiguration()` (L26)
RFC 8414 & OpenID Connect Discovery document.

- **1.** `[Sequence]` Calls `getIssuerUrl` and stores result as `issuer`
- **2.** `[Return]` 
  ```json
  {
    "issuer": "<issuer>",
    "authorization_endpoint": "<`${issuer}/eleuthia/oauth/authorize`>",
    "token_endpoint": "<`${issuer}/eleuthia/oauth/token`>",
    "userinfo_endpoint": "<`${issuer}/eleuthia/oauth/userinfo`>",
    "revocation_endpoint": "<`${issuer}/eleuthia/oauth/revoke`>",
    "introspection_endpoint": "<`${issuer}/eleuthia/oauth/introspect`>",
    "registration_endpoint": "<`${issuer}/eleuthia/oauth/register`>",
    "scopes_supported": [
      "<...SUPPORTED_SCOPES>"
    ],
    "response_types_supported": [
      "code"
    ],
    "grant_types_supported": [
      "authorization_code"
    ],
    "token_endpoint_auth_methods_supported": [
      "client_secret_basic"
    ],
    "code_challenge_methods_supported": [
      "S256"
    ]
  }
  ```

#### `getOAuthAuthorizationServerMetadata()` (L47)
RFC 8414 OAuth 2.0 Authorization Server Metadata.

- **1.** `[Sequence]` Calls `getIssuerUrl` and stores result as `issuer`
- **2.** `[Return]` 
  ```json
  {
    "issuer": "<issuer>",
    "authorization_endpoint": "<`${issuer}/eleuthia/oauth/authorize`>",
    "token_endpoint": "<`${issuer}/eleuthia/oauth/token`>",
    "revocation_endpoint": "<`${issuer}/eleuthia/oauth/revoke`>",
    "introspection_endpoint": "<`${issuer}/eleuthia/oauth/introspect`>",
    "registration_endpoint": "<`${issuer}/eleuthia/oauth/register`>",
    "scopes_supported": [
      "<...SUPPORTED_SCOPES>"
    ],
    "response_types_supported": [
      "code"
    ],
    "grant_types_supported": [
      "authorization_code"
    ],
    "code_challenge_methods_supported": [
      "S256"
    ]
  }
  ```

#### `getAuthorize(query, sessionUser)` (L66)
Validate and retrieve client details for authorization prompt.

- **1.** `[Sequence]` Define `{ client_id: clientId, redirect_uri: redirectUri, scope, state }`
  ```typescript
  const { client_id: clientId, redirect_uri: redirectUri, scope, state } = query
  ```
- **2.** `[Sequence]` Calls `assertSafeOAuthRedirectUri`
- **3.** `[Sequence]` Database `first` on `OAuthClient` and stores it as `client`
- **4.** `[If]` `!client`
  - **4.1.** `[Error]` Throws `NotFound` (HTTP 404) — `OAuth application '${clientId}' was not found.`
- **5.** `[If]` `client.redirectUris.length > 0 && !client.redirectUris.includes(redirectUri)`
  - **5.1.** `[Error]` Throws `BadRequest` (HTTP 400) — `The redirect URI '${redirectUri}' is not registered for this client application.`
- **6.** `[Sequence]` Calls `parseScopes` and stores result as `requestedScopes`
- **7.** `[Return]` 
  ```json
  {
    "success": true,
    "client": {
      "id": "<client.id>",
      "clientId": "<client.clientId>",
      "name": "<client.name>",
      "description": "<client.description>",
      "logoUrl": "<client.logoUrl>",
      "websiteUrl": "<client.websiteUrl>",
      "isPublic": "<client.isPublic>",
      "isTrusted": "<client.isTrusted>"
    },
    "requestedScopes": "<requestedScopes>",
    "redirectUri": "<redirectUri>",
    "state": "<state || null>",
    "currentUser": "<sessionUser ? { id: sessionUser.id, username: sessionUser.username, email: sessionUser.email, } : null>"
  }
  ```

#### `postAuthorize(body, sessionUser)` (L115)
Process user consent and issue a single-use authorization code.

- **1.** `[Sequence]` Define `{ client_id: clientId, redirect_uri: redirectUri, scope, state, code_challenge: codeChallenge, code_challenge_method: codeChallengeMethod }`
  ```typescript
  const { client_id: clientId, redirect_uri: redirectUri, scope, state, code_challenge: codeChallenge, code_challenge_method: codeChallengeMethod } = body
  ```
- **2.** `[Sequence]` Calls `assertSafeOAuthRedirectUri` and stores result as `parsedUrl`
- **3.** `[Sequence]` Database `first` on `OAuthClient` and stores it as `client`
- **4.** `[If]` `!client`
  - **4.1.** `[Error]` Throws `NotFound` (HTTP 404) — `OAuth application '${clientId}' was not found.`
- **5.** `[If]` `client.redirectUris.length > 0 && !client.redirectUris.includes(redirectUri)`
  - **5.1.** `[Error]` Throws `BadRequest` (HTTP 400) — `The redirect URI '${redirectUri}' is not registered for this client application.`
- **6.** `[Sequence]` Calls `parseScopes` and stores result as `requestedScopes`
- **7.** `[Sequence]` Database `first` on `OAuthConsent` and stores it as `existingConsent`
- **8.** `[If]` `existingConsent`
  - **8.1.** `[Sequence]` Database `update` on `OAuthConsent`
- **9.** `[Else]` Otherwise
  - **9.1.** `[Sequence]` Database `create` on `OAuthConsent`
- **10.** `[Sequence]` Calls `generateSecureToken` and stores result as `authCode`
- **11.** `[Sequence]` Define `expiresAt`
  ```typescript
  const expiresAt = new Date(Date.now() + ELEUTHIA_OAUTH.AUTH_CODE_TTL_MS)
  ```
- **12.** `[Sequence]` Database `create` on `OAuthAuthorizationCode`
- **13.** `[Sequence]` Calls `parsedUrl.searchParams.set`
- **14.** `[If]` `state`
  - **14.1.** `[Sequence]` Calls `parsedUrl.searchParams.set`
- **15.** `[Sequence]` Define `redirectUrl`
  ```typescript
  const redirectUrl = parsedUrl.toString()
  ```
- **16.** `[Return]` 
  ```json
  {
    "success": true,
    "code": "<authCode>",
    "redirectUrl": "<redirectUrl>",
    "state": "<state || null>"
  }
  ```

#### `handleAuthorizationCodeGrant(body, effectiveClientSecret)` (L188)
RFC 6749 Token Endpoint: Exchange authorization code or refresh token.

- **1.** `[Sequence]` Define `{ code, redirect_uri: redirectUri, code_verifier: codeVerifier }`
  ```typescript
  const { code, redirect_uri: redirectUri, code_verifier: codeVerifier } = body
  ```
- **2.** `[If]` `!code`
  - **2.1.** `[Error]` Throws `BadRequest` (HTTP 400) — 'Missing required 'code' parameter.'
- **3.** `[Sequence]` Database `first` on `OAuthAuthorizationCode` and stores it as `authCode`
- **4.** `[If]` `!authCode`
  - **4.1.** `[Error]` Throws `BadRequest` (HTTP 400) — 'Invalid or expired authorization code.'
- **5.** `[If]` `authCode.usedAt !== null`
  - **5.1.** `[Sequence]` Database `updateAll` on `OAuthAccessToken`
  - **5.2.** `[Error]` Throws `BadRequest` (HTTP 400) — 'Authorization code already used. Potential replay detected.'
- **6.** `[If]` `toDate(authCode.expiresAt).getTime() < Date.now()`
  - **6.1.** `[Error]` Throws `BadRequest` (HTTP 400) — 'Authorization code has expired.'
- **7.** `[If]` `authCode.redirectUri && authCode.redirectUri !== redirectUri`
  - **7.1.** `[Error]` Throws `BadRequest` (HTTP 400) — 'The redirect_uri provided does not match the authorization request.'
- **8.** `[If]` `authCode.codeChallenge`
  - **8.1.** `[If]` `!codeVerifier`
    - **8.1.1.** `[Error]` Throws `BadRequest` (HTTP 400) — 'Missing 'code_verifier' required for PKCE verification.'
  - **8.2.** `[Sequence]` Define `method`
    ```typescript
    const method = authCode.codeChallengeMethod as "S256" | "plain" || 'S256'
    ```
  - **8.3.** `[If]` `!verifyPkceChallenge(codeVerifier, authCode.codeChallenge, method)`
    - **8.3.1.** `[Error]` Throws `BadRequest` (HTTP 400) — 'PKCE verification failed: code_verifier does not match challenge.'
- **9.** `[If]` `!authCode.client.isPublic && authCode.client.clientSecret`
  - **9.1.** `[If]` `!effectiveClientSecret || !verifyClientSecret(effectiveClientSecret, authCode.client.clientSecret)`
    - **9.1.1.** `[Error]` Throws `Unauthorized` (HTTP 401) — 'Client authentication failed.'
- **10.** `[Sequence]` Database `update` on `OAuthAuthorizationCode`
- **11.** `[Sequence]` Calls `generateSecureToken` and stores result as `accessToken`
- **12.** `[Sequence]` Calls `generateSecureToken` and stores result as `refreshToken`
- **13.** `[Sequence]` Database `all` on `OAuthAccessToken`
- **14.** `[Return]` 
  ```json
  {
    "access_token": "<accessToken>",
    "token_type": "<\"Bearer\" as const>",
    "expires_in": "<ELEUTHIA_OAUTH.ACCESS_TOKEN_TTL_SECONDS>",
    "refresh_token": "<refreshToken>",
    "scope": "<authCode.scopes.join(' ')>"
  }
  ```

#### `parseBasicAuthHeader(authHeader)`: `{ clientId?: string clientSecret?: string }` (L264)

- **1.** `[If]` `!authHeader || !authHeader.startsWith('Basic ')`
  - **1.1.** `[Return]` 
    ```json
    {}
    ```
- **2.** `[Try]` Try block
  - **2.1.** `[Sequence]` Define `decoded`, `[u, p]`
    ```typescript
    const decoded = Buffer.from(authHeader.slice('Basic '.length).trim(), 'base64').toString('utf-8')
    const [u, p] = decoded.split(':')
    ```
  - **2.2.** `[Return]` 
    ```json
    {
      "clientId": "<u || undefined>",
      "clientSecret": "<p || undefined>"
    }
    ```
- **3.** `[Catch]` Catch (`err`)
  - **3.1.** `[Return]` 
    ```json
    {}
    ```

#### `handleRefreshTokenGrant(body)` (L278)

- **1.** `[Sequence]` Define `{ refresh_token: refreshToken }`
  ```typescript
  const { refresh_token: refreshToken } = body
  ```
- **2.** `[If]` `!refreshToken`
  - **2.1.** `[Error]` Throws `BadRequest` (HTTP 400) — 'Missing 'refresh_token' parameter.'
- **3.** `[Sequence]` Database `first` on `OAuthRefreshToken` and stores it as `tokenRecord`
- **4.** `[If]` `!tokenRecord || tokenRecord.revokedAt || toDate(tokenRecord.expiresAt).getTime() < Date.now()`
  - **4.1.** `[Error]` Throws `BadRequest` (HTTP 400) — 'Invalid, expired, or revoked refresh token.'
- **5.** `[Sequence]` Calls `generateSecureToken` and stores result as `newAccessToken`
- **6.** `[Sequence]` Calls `generateSecureToken` and stores result as `newRefreshToken`
- **7.** `[Sequence]` Define `accessExpiresAt`, `refreshExpiresAt`
  ```typescript
  const accessExpiresAt = new Date(Date.now() + ELEUTHIA_OAUTH.ACCESS_TOKEN_TTL_MS)
  const refreshExpiresAt = new Date(Date.now() + ELEUTHIA_OAUTH.REFRESH_TOKEN_TTL_MS)
  ```
- **8.** `[Sequence]` Database `update` on `OAuthRefreshToken`
- **9.** `[Sequence]` Database `all` on `OAuthAccessToken`
- **10.** `[Return]` 
  ```json
  {
    "access_token": "<newAccessToken>",
    "token_type": "<\"Bearer\" as const>",
    "expires_in": "<ELEUTHIA_OAUTH.ACCESS_TOKEN_TTL_SECONDS>",
    "refresh_token": "<newRefreshToken>",
    "scope": "<tokenRecord.scopes.join(' ')>"
  }
  ```

#### `postToken(body, authHeader)` (L332)

- **1.** `[Sequence]` Calls `this.parseBasicAuthHeader` and stores result as `basicAuth`
- **2.** `[Sequence]` Define `effectiveClientId`, `effectiveClientSecret`, `{ grant_type: grantType }`
  ```typescript
  const effectiveClientId = body.client_id || basicAuth.clientId
  const effectiveClientSecret = body.client_secret || basicAuth.clientSecret
  const { grant_type: grantType } = body
  ```
- **3.** `[If]` `grantType === 'authorization_code'`
  - **3.1.** `[Return]`  — `await this.handleAuthorizationCodeGrant(body, effectiveClientSecret)`
- **4.** `[If]` `grantType === 'refresh_token'`
  - **4.1.** `[Return]`  — `await this.handleRefreshTokenGrant(body)`
- **5.** `[If]` `grantType === 'client_credentials'`
  - **5.1.** `[If]` `!effectiveClientId || !effectiveClientSecret`
    - **5.1.1.** `[Error]` Throws `Unauthorized` (HTTP 401) — 'Client ID and Client Secret are required.'
  - **5.2.** `[Sequence]` Database `first` on `OAuthClient` and stores it as `client`
  - **5.3.** `[If]` `!client || !client.clientSecret || !verifyClientSecret(effectiveClientSecret, client.clientSecret)`
    - **5.3.1.** `[Error]` Throws `Unauthorized` (HTTP 401) — 'Invalid client credentials.'
  - **5.4.** `[Sequence]` Calls `generateSecureToken` and stores result as `accessToken`
  - **5.5.** `[Sequence]` Define `accessExpiresAt`
    ```typescript
    const accessExpiresAt = new Date(Date.now() + ELEUTHIA_OAUTH.ACCESS_TOKEN_TTL_MS)
    ```
  - **5.6.** `[Sequence]` Calls `parseScopes` and stores result as `scopes`
  - **5.7.** `[Sequence]` Database `create` on `OAuthAccessToken`
  - **5.8.** `[Return]` 
    ```json
    {
      "access_token": "<accessToken>",
      "token_type": "<\"Bearer\" as const>",
      "expires_in": "<ELEUTHIA_OAUTH.ACCESS_TOKEN_TTL_SECONDS>",
      "scope": "<scopes.join(' ')>"
    }
    ```
- **6.** `[Error]` Throws `BadRequest` (HTTP 400) — `Unsupported grant_type '${grantType}'.`

#### `getUserinfo(sessionUser)` (L391)
OIDC UserInfo endpoint: returns identity claims for the authenticated subject.

- **1.** `[Sequence]` Database `first` on `User` and stores it as `user`
- **2.** `[If]` `!user`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — 'User profile not found.'
- **3.** `[Return]` 
  ```json
  {
    "sub": "<user.id>",
    "id": "<user.id>",
    "username": "<user.username>",
    "name": "<user.username>",
    "email": "<user.email>",
    "email_verified": "<Boolean(user.email)>",
    "permissions": [
      "<...user.permissions>"
    ]
  }
  ```

#### `postRevoke(body)` (L412)
RFC 7009 Token Revocation endpoint.

- **1.** `[Sequence]` Define `{ token }`
  ```typescript
  const { token } = body
  ```
- **2.** `[If]` `token`
  - **2.1.** `[Sequence]` Database `all` on `OAuthAccessToken`
- **3.** `[Return]` 
  ```json
  {
    "success": true,
    "message": "Token has been revoked"
  }
  ```

#### `postIntrospect(body)` (L434)
RFC 7662 Token Introspection endpoint.

- **1.** `[Sequence]` Define `{ token }`
  ```typescript
  const { token } = body
  ```
- **2.** `[If]` `!token`
  - **2.1.** `[Return]` 
    ```json
    {
      "active": false
    }
    ```
- **3.** `[Sequence]` Database `first` on `OAuthAccessToken` and stores it as `accessToken`
- **4.** `[If]` `accessToken && !accessToken.revokedAt && toDate(accessToken.expiresAt).getTime() > Date.now()`
  - **4.1.** `[Return]` 
    ```json
    {
      "active": true,
      "client_id": "<accessToken.client.clientId>",
      "sub": "<accessToken.userId>",
      "scope": "<accessToken.scopes.join(' ')>",
      "exp": "<Math.floor(toDate(accessToken.expiresAt).getTime() / TIME.MS_PER_SECOND)>"
    }
    ```
- **5.** `[Sequence]` Database `first` on `OAuthRefreshToken` and stores it as `refreshToken`
- **6.** `[If]` `refreshToken && !refreshToken.revokedAt && toDate(refreshToken.expiresAt).getTime() > Date.now()`
  - **6.1.** `[Return]` 
    ```json
    {
      "active": true,
      "client_id": "<refreshToken.client.clientId>",
      "sub": "<refreshToken.userId>",
      "scope": "<refreshToken.scopes.join(' ')>",
      "exp": "<Math.floor(toDate(refreshToken.expiresAt).getTime() / TIME.MS_PER_SECOND)>"
    }
    ```
- **7.** `[Return]` 
  ```json
  {
    "active": false
  }
  ```

#### `postRegisterClient(body, sessionUser)` (L480)
RFC 7591 Dynamic Client Registration endpoint.

- **1.** `[If]` `!sessionUser?.id`
  - **1.1.** `[Error]` Throws `Unauthorized` (HTTP 401) — 'Authentication required to register an OAuth application.'
- **2.** `[Sequence]` Define `ownerUserId`
  ```typescript
  const ownerUserId = sessionUser.id
  ```
- **3.** `[Sequence]` Calls `generateClientId` and stores result as `clientId`
- **4.** `[Sequence]` Calls `Boolean` and stores result as `isPublic`
- **5.** `[Sequence]` Define `rawSecret`, `hashedSecret`
  ```typescript
  let rawSecret: string | undefined = undefined
  let hashedSecret: string | null = null
  ```
- **6.** `[If]` `!isPublic`
  - **6.1.** `[Sequence]` Assign `rawSecret`
    ```typescript
    rawSecret = generateClientSecret()
    ```
  - **6.2.** `[Sequence]` Assign `hashedSecret`
    ```typescript
    hashedSecret = hashClientSecret(rawSecret)
    ```
- **7.** `[Sequence]` Calls `parseScopes` and stores result as `scopes`
- **8.** `[Sequence]` Database `create` on `OAuthClient` and stores it as `client`
- **9.** `[Return]` 
  ```json
  {
    "client_id": "<client.clientId>",
    "client_secret": "<rawSecret>",
    "client_name": "<client.name>",
    "redirect_uris": [
      "<...client.redirectUris>"
    ],
    "scopes": [
      "<...client.allowedScopes>"
    ]
  }
  ```

#### `listApps(userId)` (L523)

- **1.** `[Sequence]` Database `all` on `OAuthClient` and stores it as `clients`
- **2.** `[Return]` 
  ```json
  {
    "success": true,
    "clients": "<clients.map((c) => ({ id: c.id, clientId: c.clientId, name: c.name, description: c.description, logoUrl: c.logoUrl, websiteUrl: c.websiteUrl, ...)>"
  }
  ```

#### `createApp(userId, body)` (L545)

- **1.** `[Sequence]` Calls `generateClientId` and stores result as `clientId`
- **2.** `[Sequence]` Calls `Boolean` and stores result as `isPublic`
- **3.** `[Sequence]` Define `rawSecret`, `hashedSecret`
  ```typescript
  let rawSecret: string | undefined = undefined
  let hashedSecret: string | null = null
  ```
- **4.** `[If]` `!isPublic`
  - **4.1.** `[Sequence]` Assign `rawSecret`
    ```typescript
    rawSecret = generateClientSecret()
    ```
  - **4.2.** `[Sequence]` Assign `hashedSecret`
    ```typescript
    hashedSecret = hashClientSecret(rawSecret)
    ```
- **5.** `[Sequence]` Database `create` on `OAuthClient` and stores it as `client`
- **6.** `[Return]` 
  ```json
  {
    "success": true,
    "client": {
      "id": "<client.id>",
      "clientId": "<client.clientId>",
      "clientSecret": "<rawSecret>",
      "name": "<client.name>",
      "description": "<client.description>",
      "logoUrl": "<client.logoUrl>",
      "websiteUrl": "<client.websiteUrl>",
      "redirectUris": [
        "<...client.redirectUris>"
      ],
      "isPublic": "<client.isPublic>",
      "isTrusted": "<client.isTrusted>",
      "createdAt": "<toDate(client.createdAt).toISOString()>"
    }
  }
  ```

#### `getApp(userId, idOrClientId)` (L587)

- **1.** `[Sequence]` Database `first` on `OAuthClient` and stores it as `client`
- **2.** `[If]` `!client`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `OAuth application '${idOrClientId}' was not found.`
- **3.** `[Return]` 
  ```json
  {
    "success": true,
    "client": {
      "id": "<client.id>",
      "clientId": "<client.clientId>",
      "name": "<client.name>",
      "description": "<client.description>",
      "logoUrl": "<client.logoUrl>",
      "websiteUrl": "<client.websiteUrl>",
      "redirectUris": [
        "<...client.redirectUris>"
      ],
      "isPublic": "<client.isPublic>",
      "isTrusted": "<client.isTrusted>",
      "createdAt": "<toDate(client.createdAt).toISOString()>",
      "updatedAt": "<toDate(client.updatedAt).toISOString()>"
    }
  }
  ```

#### `updateApp(userId, idOrClientId, body)` (L614)

- **1.** `[Sequence]` Database `first` on `OAuthClient` and stores it as `client`
- **2.** `[If]` `!client`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `OAuth application '${idOrClientId}' was not found.`
- **3.** `[Sequence]` Database `update` on `OAuthClient` and stores it as `updated`
- **4.** `[If]` `!updated`
  - **4.1.** `[Error]` Throws `NotFound` (HTTP 404) — `OAuth application '${idOrClientId}' was not found.`
- **5.** `[Return]` 
  ```json
  {
    "success": true,
    "client": {
      "id": "<updated.id>",
      "clientId": "<updated.clientId>",
      "name": "<updated.name>",
      "description": "<updated.description>",
      "logoUrl": "<updated.logoUrl>",
      "websiteUrl": "<updated.websiteUrl>",
      "redirectUris": [
        "<...updated.redirectUris>"
      ],
      "isPublic": "<updated.isPublic>",
      "isTrusted": "<updated.isTrusted>",
      "createdAt": "<toDate(updated.createdAt).toISOString()>",
      "updatedAt": "<toDate(updated.updatedAt).toISOString()>"
    }
  }
  ```

#### `deleteApp(userId, idOrClientId)` (L656)

- **1.** `[Sequence]` Database `first` on `OAuthClient` and stores it as `client`
- **2.** `[If]` `!client`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `OAuth application '${idOrClientId}' was not found.`
- **3.** `[Sequence]` Database `delete` on `OAuthClient`
- **4.** `[Return]` 
  ```json
  {
    "success": true,
    "message": "<`OAuth application '${client.name}' deleted successfully.`>"
  }
  ```

#### `regenerateSecret(userId, idOrClientId)` (L673)

- **1.** `[Sequence]` Database `first` on `OAuthClient` and stores it as `client`
- **2.** `[If]` `!client`
  - **2.1.** `[Error]` Throws `NotFound` (HTTP 404) — `OAuth application '${idOrClientId}' was not found.`
- **3.** `[Sequence]` Calls `generateClientSecret` and stores result as `newSecret`
- **4.** `[Sequence]` Calls `hashClientSecret` and stores result as `hashed`
- **5.** `[Sequence]` Database `update` on `OAuthClient`
- **6.** `[Return]` 
  ```json
  {
    "success": true,
    "clientSecret": "<newSecret>"
  }
  ```

#### `listAuthorizations(userId)` (L699)

- **1.** `[Sequence]` Database `all` on `OAuthConsent` and stores it as `consents`
- **2.** `[Return]` 
  ```json
  {
    "success": true,
    "authorizations": "<consents.map((c) => ({ id: c.id, clientId: c.client.clientId, appName: c.client.name, appLogo: c.client.logoUrl, websiteUrl: c.client.websiteUrl, scopes: [...c.scopes], ...)>"
  }
  ```

#### `revokeAuthorization(userId, idOrClientId)` (L719)

- **1.** `[Sequence]` Database `first` on `OAuthClient` and stores it as `targetClient`
- **2.** `[Sequence]` Database `first` on `OAuthConsent` and stores it as `consent`
- **3.** `[If]` `!consent`
  - **3.1.** `[Error]` Throws `NotFound` (HTTP 404) — 'User authorization grant not found.'
- **4.** `[Sequence]` Database `all` on `OAuthConsent`
- **5.** `[Return]` 
  ```json
  {
    "success": true,
    "message": "Authorization grant and associated tokens have been revoked."
  }
  ```

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [apps/eleuthia/constants.ts](../constants.md) ([[apps/eleuthia/constants]]) — `ELEUTHIA_OAUTH`, `TIME`
- [core/base/base.serv.ts](../../../core/base/base.serv.md) ([[core/base/base.serv]]) — `BaseService`
- [core/utils/oauth.ts](../../../core/utils/oauth.md) ([[core/utils/oauth]]) — `SUPPORTED_SCOPES`, `parseScopes`, `generateClientId`, `generateClientSecret`, `hashClientSecret`, `verifyClientSecret`, `verifyPkceChallenge`, `generateSecureToken`, `getIssuerUrl`
- [core/errors/http-errors.ts](../../../core/errors/http-errors.md) ([[core/errors/http-errors]]) — `BadRequest`, `NotFound`, `Unauthorized`
- [core/plugins/session.ts](../../../core/plugins/session.md) ([[core/plugins/session]]) — `SessionUser`
- `apps/eleuthia/oauth/oauth.model.ts` — `EleuthiaOAuthModel`

### External / Workspace Packages
- `@NamelessLiberty/db` — `prisma`, `or`, `toDate`

### Called By / Imported By
- [apps/eleuthia/oauth/oauth-discovery.ctrl.ts](./oauth-discovery.ctrl.md) ([[apps/eleuthia/oauth/oauth-discovery.ctrl]]) — `EleuthiaOAuthServ`
- [apps/eleuthia/oauth/oauth.ctrl.ts](./oauth.ctrl.md) ([[apps/eleuthia/oauth/oauth.ctrl]]) — `EleuthiaOAuthServ`
