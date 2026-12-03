# oauth-discovery.ctrl.ts

- **Source**: [`apps/eleuthia/oauth/oauth-discovery.ctrl.ts`](../../../../../../../apps/elysia/src/apps/eleuthia/oauth/oauth-discovery.ctrl.ts)
- **Layer / Role**: Controller (HTTP / WS Routes)

## HTTP / WebSocket Routes & Algorithms

| Method | Path | Summary | Tags | Request Schemas | Responses | Calls |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/.well-known/openid-configuration` | OpenID Connect discovery document | OAuth 2.0 Discovery | — | `200`: `EleuthiaOAuthModel.openidConfigResponse` | `EleuthiaOAuthServ.getOpenIdConfiguration` |
| `GET` | `/.well-known/oauth-authorization-server` | OAuth 2.0 authorization server metadata | OAuth 2.0 Discovery | — | `200`: `EleuthiaOAuthModel.oauthServerConfigResponse` | `EleuthiaOAuthServ.getOAuthAuthorizationServerMetadata` |

### `GET /.well-known/openid-configuration` (L5)
RFC 8414 & OpenID Connect 1.0 machine-readable discovery metadata.

- **1.** `[Return]`  — `EleuthiaOAuthServ.getOpenIdConfiguration()`

### `GET /.well-known/oauth-authorization-server` (L5)
RFC 8414 OAuth 2.0 authorization server configuration metadata.

- **1.** `[Return]`  — `EleuthiaOAuthServ.getOAuthAuthorizationServerMetadata()`

## Exported Types, Methods & Algorithms

### `const eleuthiaOAuthDiscovery` (L5)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- `apps/eleuthia/oauth/oauth.model.ts` — `EleuthiaOAuthModel`
- [apps/eleuthia/oauth/oauth.serv.ts](./oauth.serv.md) ([[apps/eleuthia/oauth/oauth.serv]]) — `EleuthiaOAuthServ`

### External / Workspace Packages
- `elysia` — `Elysia`

### Called By / Imported By
- [apps/controllers.generated.ts](../../controllers.generated.md) ([[apps/controllers.generated]]) — `_ctrl_28`
