# connections.ctrl.ts

- **Source**: [`apps/eleuthia/connections/connections.ctrl.ts`](../../../../../../../apps/elysia/src/apps/eleuthia/connections/connections.ctrl.ts)
- **Layer / Role**: Controller (HTTP / WS Routes)

## HTTP / WebSocket Routes & Algorithms

| Method | Path | Summary | Tags | Request Schemas | Responses | Calls |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/eleuthia/connections/` | Get paginated connected accounts for authenticated user (10 per page default) | Eleuthia Connections | query: `EleuthiaConnectionsModel.listConnectionsQuery` | `200`: `EleuthiaConnectionsModel.listConnectionsResponse`<br>`401`: `EleuthiaConnectionsModel.unauthorizedError`<br>`422`: `EleuthiaConnectionsModel.validationError` | `EleuthiaConnectionsServ.listConnections` |
| `POST` | `/eleuthia/connections/` | Create or update connected account with manual credentials or API Key | Eleuthia Connections | body: `EleuthiaConnectionsModel.createConnectionBody` | `200`: `EleuthiaConnectionsModel.createConnectionResponse`<br>`400`: `EleuthiaConnectionsModel.badRequestError`<br>`401`: `EleuthiaConnectionsModel.unauthorizedError`<br>`422`: `EleuthiaConnectionsModel.validationError` | `EleuthiaConnectionsServ.createManualConnection` |
| `GET` | `/eleuthia/connections/providers` | Get available third-party integration providers and capability matrix | Eleuthia Connections | — | `200`: `EleuthiaConnectionsModel.listProvidersResponse` | `EleuthiaConnectionsServ.listProviders` |
| `GET` | `/eleuthia/connections/search` | Search media or lookup external item ID via third-party provider proxy | Eleuthia Connections | query: `EleuthiaConnectionsModel.searchQuery` | `200`: `EleuthiaConnectionsModel.searchResponse`<br>`400`: `EleuthiaConnectionsModel.badRequestError`<br>`401`: `EleuthiaConnectionsModel.unauthorizedError`<br>`422`: `EleuthiaConnectionsModel.validationError` | `EleuthiaConnectionsServ.searchProxy` |
| `GET` | `/eleuthia/connections/:connectionId/auth` | Get OAuth initiation URL and CSRF state token for target connection or provider | Eleuthia Connections | params: `EleuthiaConnectionsModel.connectionParam`<br>query: `EleuthiaConnectionsModel.getAuthUrlQuery` | `200`: `EleuthiaConnectionsModel.getAuthUrlResponse`<br>`400`: `EleuthiaConnectionsModel.badRequestError`<br>`401`: `EleuthiaConnectionsModel.unauthorizedError`<br>`404`: `EleuthiaConnectionsModel.notFoundError`<br>`422`: `EleuthiaConnectionsModel.validationError` | `EleuthiaConnectionsServ.getAuthUrl` |
| `GET` | `/eleuthia/connections/:connectionId/callback` | OAuth callback handler to exchange code and persist encrypted tokens | Eleuthia Connections | params: `EleuthiaConnectionsModel.connectionParam`<br>query: `EleuthiaConnectionsModel.callbackQuery` | — | `EleuthiaConnectionsServ.handleOAuthCallback` |
| `GET` | `/eleuthia/connections/callback` | Fallback OAuth callback handler to exchange code and persist encrypted tokens | Eleuthia Connections | query: `EleuthiaConnectionsModel.callbackQuery` | — | `EleuthiaConnectionsServ.handleOAuthCallback` |
| `POST` | `/eleuthia/connections/:connectionId/sync` | Trigger immediate synchronization of library or watchlist from provider | Eleuthia Connections | params: `EleuthiaConnectionsModel.connectionParam` | `200`: `EleuthiaConnectionsModel.syncResponse`<br>`401`: `EleuthiaConnectionsModel.unauthorizedError`<br>`404`: `EleuthiaConnectionsModel.notFoundError`<br>`422`: `EleuthiaConnectionsModel.validationError` | `EleuthiaConnectionsServ.syncConnection` |
| `POST` | `/eleuthia/connections/:connectionId/test` | Test connection health and validity against external provider API | Eleuthia Connections | params: `EleuthiaConnectionsModel.connectionParam` | `200`: `EleuthiaConnectionsModel.testConnectionResponse`<br>`401`: `EleuthiaConnectionsModel.unauthorizedError`<br>`404`: `EleuthiaConnectionsModel.notFoundError`<br>`422`: `EleuthiaConnectionsModel.validationError` | `EleuthiaConnectionsServ.testConnection` |
| `GET` | `/eleuthia/connections/:connectionId` | Get single connected account info strictly by connection ID (UUID) | Eleuthia Connections | params: `EleuthiaConnectionsModel.connectionParam` | `200`: `EleuthiaConnectionsModel.singleConnectionResponse`<br>`401`: `EleuthiaConnectionsModel.unauthorizedError`<br>`404`: `EleuthiaConnectionsModel.notFoundError`<br>`422`: `EleuthiaConnectionsModel.validationError` | `EleuthiaConnectionsServ.getConnection` |
| `PATCH` | `/eleuthia/connections/:connectionId` | Update integration settings or profile info strictly by connection ID (UUID) | Eleuthia Connections | params: `EleuthiaConnectionsModel.connectionParam`<br>body: `EleuthiaConnectionsModel.updateConnectionBody` | `200`: `EleuthiaConnectionsModel.updateConnectionResponse`<br>`401`: `EleuthiaConnectionsModel.unauthorizedError`<br>`404`: `EleuthiaConnectionsModel.notFoundError`<br>`422`: `EleuthiaConnectionsModel.validationError` | `EleuthiaConnectionsServ.updateConnection` |
| `DELETE` | `/eleuthia/connections/:connectionId` | Disconnect and delete integration record strictly by connection ID (UUID) | Eleuthia Connections | params: `EleuthiaConnectionsModel.connectionParam` | `200`: `EleuthiaConnectionsModel.deleteConnectionResponse`<br>`401`: `EleuthiaConnectionsModel.unauthorizedError`<br>`404`: `EleuthiaConnectionsModel.notFoundError`<br>`422`: `EleuthiaConnectionsModel.validationError` | `EleuthiaConnectionsServ.deleteConnection` |

### `GET /eleuthia/connections/` (L9)

- **1.** `[Sequence]` Validates request input (TypeBox) — query: `EleuthiaConnectionsModel.listConnectionsQuery`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaConnectionsServ.listConnections(user.id, query)`

### `POST /eleuthia/connections/` (L9)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `EleuthiaConnectionsModel.createConnectionBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaConnectionsServ.createManualConnection(user.id, body)`

### `GET /eleuthia/connections/providers` (L9)

- **1.** `[Return]`  — `EleuthiaConnectionsServ.listProviders()`

### `GET /eleuthia/connections/search` (L9)

- **1.** `[Sequence]` Validates request input (TypeBox) — query: `EleuthiaConnectionsModel.searchQuery`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaConnectionsServ.searchProxy(user.id, query)`

### `GET /eleuthia/connections/:connectionId/auth` (L9)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaConnectionsModel.connectionParam`, query: `EleuthiaConnectionsModel.getAuthUrlQuery`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Sequence]` Calls `EleuthiaConnectionsServ.getAuthUrl` and stores result as `authResult`
- **4.** `[If]` `authResult.state && (cookie as any)?.oauth_state`
  - **4.1.** `[Sequence]` Calls `cookie as any.oauth_state.set`
- **5.** `[Return]`  — `authResult`

### `GET /eleuthia/connections/:connectionId/callback` (L9)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaConnectionsModel.connectionParam`, query: `EleuthiaConnectionsModel.callbackQuery`
- **2.** `[Sequence]` Define `cookieState`, `rawState`, `statePayload`
  ```typescript
  const cookieState = (cookie as any)?.oauth_state?.value
  const rawState = query.state || cookieState
  const statePayload = rawState ? verifyOAuthStateToken(rawState) : null
  ```
- **3.** `[If]` `query.error`
  - **3.1.** `[If]` `request.headers.get("accept")?.includes("text/html")`
    - **3.1.1.** `[Sequence]` Calls `validateReturnToUrl` and stores result as `redirectUrl`
    - **3.1.2.** `[Sequence]` Calls `redirectUrl.searchParams.set`
    - **3.1.3.** `[Sequence]` Calls `redirectUrl.searchParams.set`
    - **3.1.4.** `[Return]`  — `Response.redirect(redirectUrl.toString(), 302)`
  - **3.2.** `[Error]` Throws `BadRequest` (HTTP 400) — query.error_description || query.error
- **4.** `[Sequence]` Define `userId`
  ```typescript
  const userId = userSession.user?.id || statePayload?.userId
  ```
- **5.** `[If]` `!userId`
  - **5.1.** `[Error]` Throws `Unauthorized` (HTTP 401) — 'Authentication required'
- **6.** `[Sequence]` Define `effectiveQuery`
  ```typescript
  const effectiveQuery = { ...query, state: rawState || query.state, }
  ```
- **7.** `[Sequence]` Calls `EleuthiaConnectionsServ.handleOAuthCallback` and stores result as `result`
- **8.** `[If]` `(cookie as any)?.oauth_state`
  - **8.1.** `[Try]` Try block
    - **8.1.1.** `[Sequence]` Calls `cookie as any.oauth_state.remove`
  - **8.2.** `[Catch]` Catch (`err`)
- **9.** `[If]` `request.headers.get("accept")?.includes("text/html")`
  - **9.1.** `[Sequence]` Calls `validateReturnToUrl` and stores result as `redirectUrl`
  - **9.2.** `[Sequence]` Calls `redirectUrl.searchParams.set`
  - **9.3.** `[Sequence]` Calls `redirectUrl.searchParams.set`
  - **9.4.** `[Return]`  — `Response.redirect(redirectUrl.toString(), 302)`
- **10.** `[Return]`  — `result`

### `GET /eleuthia/connections/callback` (L9)

- **1.** `[Sequence]` Validates request input (TypeBox) — query: `EleuthiaConnectionsModel.callbackQuery`
- **2.** `[Sequence]` Define `cookieState`, `rawState`, `statePayload`
  ```typescript
  const cookieState = (cookie as any)?.oauth_state?.value
  const rawState = query.state || cookieState
  const statePayload = rawState ? verifyOAuthStateToken(rawState) : null
  ```
- **3.** `[If]` `query.error`
  - **3.1.** `[If]` `request.headers.get("accept")?.includes("text/html")`
    - **3.1.1.** `[Sequence]` Calls `validateReturnToUrl` and stores result as `redirectUrl`
    - **3.1.2.** `[Sequence]` Calls `redirectUrl.searchParams.set`
    - **3.1.3.** `[Sequence]` Calls `redirectUrl.searchParams.set`
    - **3.1.4.** `[Return]`  — `Response.redirect(redirectUrl.toString(), 302)`
  - **3.2.** `[Error]` Throws `BadRequest` (HTTP 400) — query.error_description || query.error
- **4.** `[Sequence]` Define `userId`
  ```typescript
  const userId = userSession.user?.id || statePayload?.userId
  ```
- **5.** `[If]` `!userId`
  - **5.1.** `[Error]` Throws `Unauthorized` (HTTP 401) — 'Authentication required'
- **6.** `[Sequence]` Define `providerKey`, `effectiveQuery`
  ```typescript
  const providerKey = statePayload?.provider?.toLowerCase() || 'connection'
  const effectiveQuery = { ...query, state: rawState || query.state, }
  ```
- **7.** `[Sequence]` Calls `EleuthiaConnectionsServ.handleOAuthCallback` and stores result as `result`
- **8.** `[If]` `(cookie as any)?.oauth_state`
  - **8.1.** `[Try]` Try block
    - **8.1.1.** `[Sequence]` Calls `cookie as any.oauth_state.remove`
  - **8.2.** `[Catch]` Catch (`err`)
- **9.** `[If]` `request.headers.get("accept")?.includes("text/html")`
  - **9.1.** `[Sequence]` Calls `validateReturnToUrl` and stores result as `redirectUrl`
  - **9.2.** `[Sequence]` Calls `redirectUrl.searchParams.set`
  - **9.3.** `[Sequence]` Calls `redirectUrl.searchParams.set`
  - **9.4.** `[Return]`  — `Response.redirect(redirectUrl.toString(), 302)`
- **10.** `[Return]`  — `result`

### `POST /eleuthia/connections/:connectionId/sync` (L9)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaConnectionsModel.connectionParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaConnectionsServ.syncConnection(user.id, params.connectionId)`

### `POST /eleuthia/connections/:connectionId/test` (L9)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaConnectionsModel.connectionParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaConnectionsServ.testConnection(user.id, params.connectionId)`

### `GET /eleuthia/connections/:connectionId` (L9)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaConnectionsModel.connectionParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaConnectionsServ.getConnection(user.id, params.connectionId)`

### `PATCH /eleuthia/connections/:connectionId` (L9)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaConnectionsModel.connectionParam`, body: `EleuthiaConnectionsModel.updateConnectionBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaConnectionsServ.updateConnection(user.id, params.connectionId, body)`

### `DELETE /eleuthia/connections/:connectionId` (L9)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaConnectionsModel.connectionParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaConnectionsServ.deleteConnection(user.id, params.connectionId)`

## Exported Types, Methods & Algorithms

### `const eleuthiaConnections` (L9)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [core/plugins/session.ts](../../../core/plugins/session.md) ([[core/plugins/session]]) — `session`
- `apps/eleuthia/connections/connections.model.ts` — `EleuthiaConnectionsModel`
- [apps/eleuthia/connections/connections.serv.ts](./connections.serv.md) ([[apps/eleuthia/connections/connections.serv]]) — `EleuthiaConnectionsServ`
- [core/errors/http-errors.ts](../../../core/errors/http-errors.md) ([[core/errors/http-errors]]) — `Unauthorized`, `BadRequest`
- [core/utils/network.ts](../../../core/utils/network.md) ([[core/utils/network]]) — `validateReturnToUrl`

### External / Workspace Packages
- `elysia` — `Elysia`
- `@NamelessLiberty/connections` — `verifyOAuthStateToken`

### Called By / Imported By
- [apps/controllers.generated.ts](../../controllers.generated.md) ([[apps/controllers.generated]]) — `_ctrl_23`
