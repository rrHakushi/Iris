# oauth.ctrl.ts

- **Source**: [`apps/eleuthia/oauth/oauth.ctrl.ts`](../../../../../../../apps/elysia/src/apps/eleuthia/oauth/oauth.ctrl.ts)
- **Layer / Role**: Controller (HTTP / WS Routes)

## HTTP / WebSocket Routes & Algorithms

| Method | Path | Summary | Tags | Request Schemas | Responses | Calls |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/eleuthia/oauth/authorize` | OAuth authorization endpoint (consent / prompt) | Eleuthia OAuth Provider | query: `EleuthiaOAuthModel.authorizeQuery` | — | `EleuthiaOAuthServ.getAuthorize` |
| `POST` | `/eleuthia/oauth/authorize` | Process OAuth authorization grant | Eleuthia OAuth Provider | body: `EleuthiaOAuthModel.authorizeBody` | — | `EleuthiaOAuthServ.postAuthorize` |
| `POST` | `/eleuthia/oauth/token` | Exchange authorization code for token | Eleuthia OAuth Provider | body: `EleuthiaOAuthModel.tokenBody` | — | `EleuthiaOAuthServ.postToken` |
| `GET` | `/eleuthia/oauth/userinfo` | Get userinfo profile for access token | Eleuthia OAuth Provider | — | — | `EleuthiaOAuthServ.getUserinfo` |
| `POST` | `/eleuthia/oauth/revoke` | Revoke OAuth token | Eleuthia OAuth Provider | body: `EleuthiaOAuthModel.revokeBody` | — | `EleuthiaOAuthServ.postRevoke` |
| `POST` | `/eleuthia/oauth/introspect` | Introspect OAuth token | Eleuthia OAuth Provider | body: `EleuthiaOAuthModel.introspectBody` | — | `EleuthiaOAuthServ.postIntrospect` |
| `POST` | `/eleuthia/oauth/register` | Dynamic client registration | Eleuthia OAuth Provider | body: `EleuthiaOAuthModel.registerClientBody` | — | `EleuthiaOAuthServ.postRegisterClient` |
| `GET` | `/eleuthia/oauth/apps` | List registered OAuth applications | Eleuthia OAuth Apps | — | — | `EleuthiaOAuthServ.listApps` |
| `POST` | `/eleuthia/oauth/apps` | Create new OAuth application | Eleuthia OAuth Apps | body: `EleuthiaOAuthModel.createAppBody` | — | `EleuthiaOAuthServ.createApp` |
| `GET` | `/eleuthia/oauth/apps/:id` | Get OAuth application details | Eleuthia OAuth Apps | params: `t.Object({ id: t.String({ description: "Application database ID or Client ID" }), })` | — | `EleuthiaOAuthServ.getApp` |
| `PATCH` | `/eleuthia/oauth/apps/:id` | Update OAuth application | Eleuthia OAuth Apps | params: `t.Object({ id: t.String({ description: "Application database ID or Client ID" }), })`<br>body: `EleuthiaOAuthModel.updateAppBody` | — | `EleuthiaOAuthServ.updateApp` |
| `PUT` | `/eleuthia/oauth/apps/:id` | Update OAuth application | Eleuthia OAuth Apps | params: `t.Object({ id: t.String({ description: "Application database ID or Client ID" }), })`<br>body: `EleuthiaOAuthModel.updateAppBody` | — | `EleuthiaOAuthServ.updateApp` |
| `DELETE` | `/eleuthia/oauth/apps/:id` | Delete OAuth application | Eleuthia OAuth Apps | params: `t.Object({ id: t.String({ description: "Application database ID or Client ID" }), })` | — | `EleuthiaOAuthServ.deleteApp` |
| `POST` | `/eleuthia/oauth/apps/:id/regenerate-secret` | Regenerate OAuth application client secret | Eleuthia OAuth Apps | params: `t.Object({ id: t.String({ description: "Application database ID or Client ID" }), })` | — | `EleuthiaOAuthServ.regenerateSecret` |
| `GET` | `/eleuthia/oauth/authorizations` | List user authorized OAuth applications | Eleuthia OAuth Grants | — | — | `EleuthiaOAuthServ.listAuthorizations` |
| `DELETE` | `/eleuthia/oauth/authorizations/:id` | Revoke authorized OAuth application | Eleuthia OAuth Grants | params: `t.Object({ id: t.String({ description: "Authorization ID or Client ID to revoke", }), })` | — | `EleuthiaOAuthServ.revokeAuthorization` |

### `GET /eleuthia/oauth/authorize` (L7)
Validates client application credentials and returns details for the user consent screen.

- **1.** `[Sequence]` Validates request input (TypeBox) — query: `EleuthiaOAuthModel.authorizeQuery`
- **2.** `[Sequence]` Calls `userSession.getUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaOAuthServ.getAuthorize(query, user)`

### `POST /eleuthia/oauth/authorize` (L7)
Records user approval and issues an authorization code redirecting to the application callback.

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaOAuthModel.authorizeBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaOAuthServ.postAuthorize(body, user)`

### `POST /eleuthia/oauth/token` (L7)
RFC 6749 Token endpoint supporting authorization_code, refresh_token, and client_credentials grants.

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaOAuthModel.tokenBody`
- **2.** `[Sequence]` Calls `request.headers.get` and stores result as `authHeader`
- **3.** `[Return]`  — `await EleuthiaOAuthServ.postToken(body, authHeader)`

### `GET /eleuthia/oauth/userinfo` (L7)
OpenID Connect UserInfo endpoint returning identity profile claims.

- **1.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **2.** `[Return]`  — `await EleuthiaOAuthServ.getUserinfo(user)`

### `POST /eleuthia/oauth/revoke` (L7)
RFC 7009 Token Revocation endpoint to invalidate access or refresh tokens.

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaOAuthModel.revokeBody`
- **2.** `[Return]`  — `await EleuthiaOAuthServ.postRevoke(body)`

### `POST /eleuthia/oauth/introspect` (L7)
RFC 7662 Token Introspection endpoint returning token active state, scopes, and identity metadata.

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaOAuthModel.introspectBody`
- **2.** `[Return]`  — `await EleuthiaOAuthServ.postIntrospect(body)`

### `POST /eleuthia/oauth/register` (L7)
RFC 7591 Dynamic Client Registration endpoint for automated application registration.

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaOAuthModel.registerClientBody`
- **2.** `[Sequence]` Calls `userSession.getUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaOAuthServ.postRegisterClient(body, user)`

### `GET /eleuthia/oauth/apps` (L7)
Lists all OAuth client applications registered by the authenticated user.

- **1.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **2.** `[Return]`  — `await EleuthiaOAuthServ.listApps(user.id)`

### `POST /eleuthia/oauth/apps` (L7)
Registers a new OAuth client application and returns its credentials.

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaOAuthModel.createAppBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaOAuthServ.createApp(user.id, body)`

### `GET /eleuthia/oauth/apps/:id` (L7)
Retrieves metadata for an application owned by the authenticated user.

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `t.Object({ id: t.String({ description: "Application database ID or Client ID" }), })`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaOAuthServ.getApp(user.id, id)`

### `PATCH /eleuthia/oauth/apps/:id` (L7)
Modifies application configuration, redirect URIs, or display information.

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `t.Object({ id: t.String({ description: "Application database ID or Client ID" }), })`, body: `EleuthiaOAuthModel.updateAppBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaOAuthServ.updateApp(user.id, id, body)`

### `PUT /eleuthia/oauth/apps/:id` (L7)
Modifies application configuration, redirect URIs, or display information.

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `t.Object({ id: t.String({ description: "Application database ID or Client ID" }), })`, body: `EleuthiaOAuthModel.updateAppBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaOAuthServ.updateApp(user.id, id, body)`

### `DELETE /eleuthia/oauth/apps/:id` (L7)
Permanently deletes an OAuth application and revokes all issued tokens.

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `t.Object({ id: t.String({ description: "Application database ID or Client ID" }), })`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaOAuthServ.deleteApp(user.id, id)`

### `POST /eleuthia/oauth/apps/:id/regenerate-secret` (L7)
Invalidates existing client secret and generates a new secret.

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `t.Object({ id: t.String({ description: "Application database ID or Client ID" }), })`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaOAuthServ.regenerateSecret(user.id, id)`

### `GET /eleuthia/oauth/authorizations` (L7)
Lists all third-party applications the authenticated user has granted access to.

- **1.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **2.** `[Return]`  — `await EleuthiaOAuthServ.listAuthorizations(user.id)`

### `DELETE /eleuthia/oauth/authorizations/:id` (L7)
Revokes access for a third-party application and invalidates all associated tokens.

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `t.Object({ id: t.String({ description: "Authorization ID or Client ID to revoke", }), })`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaOAuthServ.revokeAuthorization(user.id, id)`

## Exported Types, Methods & Algorithms

### `const eleuthiaOAuth` (L7)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [constants.ts](../../../constants.md) ([[constants]]) — `HTTP_STATUS`
- [core/plugins/session.ts](../../../core/plugins/session.md) ([[core/plugins/session]]) — `session`
- `apps/eleuthia/oauth/oauth.model.ts` — `EleuthiaOAuthModel`
- [apps/eleuthia/oauth/oauth.serv.ts](./oauth.serv.md) ([[apps/eleuthia/oauth/oauth.serv]]) — `EleuthiaOAuthServ`

### External / Workspace Packages
- `elysia` — `Elysia`, `t`

### Called By / Imported By
- [apps/index.ts](../../index.md) ([[apps/index]]) — `eleuthiaOAuth`
