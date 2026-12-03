# oauth.ctrl.ts

- **Source**: [`apps/eleuthia/oauth/oauth.ctrl.ts`](../../../../../../../apps/elysia/src/apps/eleuthia/oauth/oauth.ctrl.ts)
- **Layer / Role**: Controller (HTTP / WS Routes)

## HTTP / WebSocket Routes & Algorithms

| Method | Path | Summary | Tags | Request Schemas | Responses | Calls |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/eleuthia/oauth/authorize` | OAuth authorization endpoint (consent / prompt) | Eleuthia OAuth Provider | query: `EleuthiaOAuthModel.authorizeQuery` | `200`: `EleuthiaOAuthModel.authorizeGetResponse`<br>`400`: `EleuthiaOAuthModel.badRequestError`<br>`404`: `EleuthiaOAuthModel.notFoundError`<br>`422`: `EleuthiaOAuthModel.validationError` | `EleuthiaOAuthServ.getAuthorize` |
| `POST` | `/eleuthia/oauth/authorize` | Process OAuth authorization grant | Eleuthia OAuth Provider | body: `EleuthiaOAuthModel.authorizeBody` | `200`: `EleuthiaOAuthModel.authorizePostResponse`<br>`400`: `EleuthiaOAuthModel.badRequestError`<br>`401`: `EleuthiaOAuthModel.unauthorizedError`<br>`404`: `EleuthiaOAuthModel.notFoundError`<br>`422`: `EleuthiaOAuthModel.validationError` | `EleuthiaOAuthServ.postAuthorize` |
| `POST` | `/eleuthia/oauth/token` | Exchange authorization code for token | Eleuthia OAuth Provider | body: `EleuthiaOAuthModel.tokenBody` | `200`: `EleuthiaOAuthModel.tokenResponse`<br>`400`: `EleuthiaOAuthModel.badRequestError`<br>`401`: `EleuthiaOAuthModel.unauthorizedError`<br>`422`: `EleuthiaOAuthModel.validationError` | `EleuthiaOAuthServ.postToken` |
| `GET` | `/eleuthia/oauth/userinfo` | Get userinfo profile for access token | Eleuthia OAuth Provider | — | `200`: `EleuthiaOAuthModel.userinfoResponse`<br>`401`: `EleuthiaOAuthModel.unauthorizedError`<br>`404`: `EleuthiaOAuthModel.notFoundError` | `EleuthiaOAuthServ.getUserinfo` |
| `POST` | `/eleuthia/oauth/revoke` | Revoke OAuth token | Eleuthia OAuth Provider | body: `EleuthiaOAuthModel.revokeBody` | `200`: `EleuthiaOAuthModel.revokeResponse`<br>`400`: `EleuthiaOAuthModel.badRequestError`<br>`422`: `EleuthiaOAuthModel.validationError` | `EleuthiaOAuthServ.postRevoke` |
| `POST` | `/eleuthia/oauth/introspect` | Introspect OAuth token | Eleuthia OAuth Provider | body: `EleuthiaOAuthModel.introspectBody` | `200`: `EleuthiaOAuthModel.introspectResponse`<br>`422`: `EleuthiaOAuthModel.validationError` | `EleuthiaOAuthServ.postIntrospect` |
| `POST` | `/eleuthia/oauth/register` | Dynamic client registration | Eleuthia OAuth Provider | body: `EleuthiaOAuthModel.registerClientBody` | `200`: `EleuthiaOAuthModel.registerClientResponse`<br>`400`: `EleuthiaOAuthModel.badRequestError`<br>`422`: `EleuthiaOAuthModel.validationError` | `EleuthiaOAuthServ.postRegisterClient` |
| `GET` | `/eleuthia/oauth/apps` | List registered OAuth applications | Eleuthia OAuth Apps | — | `200`: `EleuthiaOAuthModel.listAppsResponse`<br>`401`: `EleuthiaOAuthModel.unauthorizedError` | `EleuthiaOAuthServ.listApps` |
| `POST` | `/eleuthia/oauth/apps` | Create new OAuth application | Eleuthia OAuth Apps | body: `EleuthiaOAuthModel.createAppBody` | `200`: `EleuthiaOAuthModel.createAppResponse`<br>`400`: `EleuthiaOAuthModel.badRequestError`<br>`401`: `EleuthiaOAuthModel.unauthorizedError`<br>`422`: `EleuthiaOAuthModel.validationError` | `EleuthiaOAuthServ.createApp` |
| `GET` | `/eleuthia/oauth/apps/:id` | Get OAuth application details | Eleuthia OAuth Apps | params: `t.Object({ id: t.String({ description: "Application database ID or Client ID" }), })` | `200`: `EleuthiaOAuthModel.appDetailsResponse`<br>`401`: `EleuthiaOAuthModel.unauthorizedError`<br>`404`: `EleuthiaOAuthModel.notFoundError` | `EleuthiaOAuthServ.getApp` |
| `PATCH` | `/eleuthia/oauth/apps/:id` | Update OAuth application | Eleuthia OAuth Apps | params: `t.Object({ id: t.String({ description: "Application database ID or Client ID" }), })`<br>body: `EleuthiaOAuthModel.updateAppBody` | `200`: `EleuthiaOAuthModel.appDetailsResponse`<br>`400`: `EleuthiaOAuthModel.badRequestError`<br>`401`: `EleuthiaOAuthModel.unauthorizedError`<br>`404`: `EleuthiaOAuthModel.notFoundError`<br>`422`: `EleuthiaOAuthModel.validationError` | `EleuthiaOAuthServ.updateApp` |
| `PUT` | `/eleuthia/oauth/apps/:id` | Update OAuth application | Eleuthia OAuth Apps | params: `t.Object({ id: t.String({ description: "Application database ID or Client ID" }), })`<br>body: `EleuthiaOAuthModel.updateAppBody` | `200`: `EleuthiaOAuthModel.appDetailsResponse`<br>`400`: `EleuthiaOAuthModel.badRequestError`<br>`401`: `EleuthiaOAuthModel.unauthorizedError`<br>`404`: `EleuthiaOAuthModel.notFoundError`<br>`422`: `EleuthiaOAuthModel.validationError` | `EleuthiaOAuthServ.updateApp` |
| `DELETE` | `/eleuthia/oauth/apps/:id` | Delete OAuth application | Eleuthia OAuth Apps | params: `t.Object({ id: t.String({ description: "Application database ID or Client ID" }), })` | `200`: `EleuthiaOAuthModel.deleteAppResponse`<br>`401`: `EleuthiaOAuthModel.unauthorizedError`<br>`404`: `EleuthiaOAuthModel.notFoundError` | `EleuthiaOAuthServ.deleteApp` |
| `POST` | `/eleuthia/oauth/apps/:id/regenerate-secret` | Regenerate OAuth application client secret | Eleuthia OAuth Apps | params: `t.Object({ id: t.String({ description: "Application database ID or Client ID" }), })` | `200`: `EleuthiaOAuthModel.regenerateSecretResponse`<br>`401`: `EleuthiaOAuthModel.unauthorizedError`<br>`404`: `EleuthiaOAuthModel.notFoundError` | `EleuthiaOAuthServ.regenerateSecret` |
| `GET` | `/eleuthia/oauth/authorizations` | List user authorized OAuth applications | Eleuthia OAuth Grants | — | `200`: `EleuthiaOAuthModel.listAuthorizationsResponse`<br>`401`: `EleuthiaOAuthModel.unauthorizedError` | `EleuthiaOAuthServ.listAuthorizations` |
| `DELETE` | `/eleuthia/oauth/authorizations/:id` | Revoke authorized OAuth application | Eleuthia OAuth Grants | params: `t.Object({ id: t.String({ description: "Authorization ID or Client ID to revoke", }), })` | `200`: `EleuthiaOAuthModel.revokeAuthorizationResponse`<br>`401`: `EleuthiaOAuthModel.unauthorizedError`<br>`404`: `EleuthiaOAuthModel.notFoundError` | `EleuthiaOAuthServ.revokeAuthorization` |

### `GET /eleuthia/oauth/authorize` (L6)
Validates client application credentials and returns details for the user consent screen.

- **1.** `[Sequence]` Validates request input (TypeBox) — query: `EleuthiaOAuthModel.authorizeQuery`
- **2.** `[Sequence]` Calls `userSession.getUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaOAuthServ.getAuthorize(query, user)`

### `POST /eleuthia/oauth/authorize` (L6)
Records user approval and issues an authorization code redirecting to the application callback.

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaOAuthModel.authorizeBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaOAuthServ.postAuthorize(body, user)`

### `POST /eleuthia/oauth/token` (L6)
RFC 6749 Token endpoint supporting authorization_code, refresh_token, and client_credentials grants.

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaOAuthModel.tokenBody`
- **2.** `[Sequence]` Calls `request.headers.get` and stores result as `authHeader`
- **3.** `[Return]`  — `await EleuthiaOAuthServ.postToken(body, authHeader)`

### `GET /eleuthia/oauth/userinfo` (L6)
OpenID Connect UserInfo endpoint returning identity profile claims.

- **1.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **2.** `[Return]`  — `await EleuthiaOAuthServ.getUserinfo(user)`

### `POST /eleuthia/oauth/revoke` (L6)
RFC 7009 Token Revocation endpoint to invalidate access or refresh tokens.

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaOAuthModel.revokeBody`
- **2.** `[Return]`  — `await EleuthiaOAuthServ.postRevoke(body)`

### `POST /eleuthia/oauth/introspect` (L6)
RFC 7662 Token Introspection endpoint returning token active state, scopes, and identity metadata.

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaOAuthModel.introspectBody`
- **2.** `[Return]`  — `await EleuthiaOAuthServ.postIntrospect(body)`

### `POST /eleuthia/oauth/register` (L6)
RFC 7591 Dynamic Client Registration endpoint for automated application registration.

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaOAuthModel.registerClientBody`
- **2.** `[Sequence]` Calls `userSession.getUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaOAuthServ.postRegisterClient(body, user)`

### `GET /eleuthia/oauth/apps` (L6)
Lists all OAuth client applications registered by the authenticated user.

- **1.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **2.** `[Return]`  — `await EleuthiaOAuthServ.listApps(user.id)`

### `POST /eleuthia/oauth/apps` (L6)
Registers a new OAuth client application and returns its credentials.

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaOAuthModel.createAppBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaOAuthServ.createApp(user.id, body)`

### `GET /eleuthia/oauth/apps/:id` (L6)
Retrieves metadata for an application owned by the authenticated user.

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `t.Object({ id: t.String({ description: "Application database ID or Client ID" }), })`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaOAuthServ.getApp(user.id, id)`

### `PATCH /eleuthia/oauth/apps/:id` (L6)
Modifies application configuration, redirect URIs, or display information.

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `t.Object({ id: t.String({ description: "Application database ID or Client ID" }), })`, body: `EleuthiaOAuthModel.updateAppBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaOAuthServ.updateApp(user.id, id, body)`

### `PUT /eleuthia/oauth/apps/:id` (L6)
Modifies application configuration, redirect URIs, or display information.

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `t.Object({ id: t.String({ description: "Application database ID or Client ID" }), })`, body: `EleuthiaOAuthModel.updateAppBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaOAuthServ.updateApp(user.id, id, body)`

### `DELETE /eleuthia/oauth/apps/:id` (L6)
Permanently deletes an OAuth application and revokes all issued tokens.

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `t.Object({ id: t.String({ description: "Application database ID or Client ID" }), })`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaOAuthServ.deleteApp(user.id, id)`

### `POST /eleuthia/oauth/apps/:id/regenerate-secret` (L6)
Invalidates existing client secret and generates a new secret.

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `t.Object({ id: t.String({ description: "Application database ID or Client ID" }), })`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaOAuthServ.regenerateSecret(user.id, id)`

### `GET /eleuthia/oauth/authorizations` (L6)
Lists all third-party applications the authenticated user has granted access to.

- **1.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **2.** `[Return]`  — `await EleuthiaOAuthServ.listAuthorizations(user.id)`

### `DELETE /eleuthia/oauth/authorizations/:id` (L6)
Revokes access for a third-party application and invalidates all associated tokens.

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `t.Object({ id: t.String({ description: "Authorization ID or Client ID to revoke", }), })`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaOAuthServ.revokeAuthorization(user.id, id)`

## Exported Types, Methods & Algorithms

### `const eleuthiaOAuth` (L6)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [core/plugins/session.ts](../../../core/plugins/session.md) ([[core/plugins/session]]) — `session`
- `apps/eleuthia/oauth/oauth.model.ts` — `EleuthiaOAuthModel`
- [apps/eleuthia/oauth/oauth.serv.ts](./oauth.serv.md) ([[apps/eleuthia/oauth/oauth.serv]]) — `EleuthiaOAuthServ`

### External / Workspace Packages
- `elysia` — `Elysia`, `t`

### Called By / Imported By
- [apps/controllers.generated.ts](../../controllers.generated.md) ([[apps/controllers.generated]]) — `_ctrl_29`
