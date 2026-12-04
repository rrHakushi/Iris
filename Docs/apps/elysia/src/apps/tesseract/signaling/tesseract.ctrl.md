# tesseract.ctrl.ts

- **Source**: [`apps/tesseract/signaling/tesseract.ctrl.ts`](../../../../../../../apps/elysia/src/apps/tesseract/signaling/tesseract.ctrl.ts)
- **Layer / Role**: Controller (HTTP / WS Routes)

## HTTP / WebSocket Routes & Algorithms

| Method | Path | Summary | Tags | Request Schemas | Responses | Calls |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/tesseract/identity` | Get Tesseract LAN lobby scope and optional authenticated user profile | Tesseract | — | — | `tesseractServ.getIdentity` |
| `GET` | `/tesseract/rtc-config` | Get WebRTC ICE/STUN/TURN configuration for Tesseract | — | — | — | — |
| `GET` | `/tesseract/events` | Server-Sent Events signaling fallback stream for Tesseract | Tesseract | query: `TesseractModel.eventsQuery` | — | `tesseractServ.disconnectPeer`<br>`tesseractServ.connectPeer` |
| `POST` | `/tesseract/signal` | Send a Tesseract signaling frame when using SSE fallback transport | Tesseract | body: `TesseractModel.signalBody` | — | `tesseractServ.verifySseSignalAccess`<br>`tesseractServ.handleClientSignal` |

### `GET /tesseract/identity` (L9)

- **1.** `[Sequence]` Define `remoteAddr`
  ```typescript
  const remoteAddr = ( server as { requestIP?: (req: Request) => { address?: string } | null } | null )?.requestIP?.(request)?.address ?? null
  ```
- **2.** `[Return]`  — `await tesseractServ.getIdentity(request, remoteAddr)`

### `GET /tesseract/rtc-config` (L9)

- **1.** `[Sequence]` Define `iceServers`, `turnUrls`
  ```typescript
  const iceServers: Array<{ urls: string | string[] username?: string credential?: string }> = [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun1.l.google.com:19302" }, { urls: "stun:stun.cloudflare.com:3478" }]
  const turnUrls = Bun.env.TESSERACT_TURN_URLS?.split(",") .map((u) => u.trim()) .filter(Boolean)
  ```
- **2.** `[If]` `turnUrls && turnUrls.length > 0`
- **3.** `[Return]` 
  ```json
  {
    "iceServers": "<iceServers>",
    "iceCandidatePoolSize": 4
  }
  ```

### `GET /tesseract/events` (L9)

- **1.** `[Sequence]` Validates request input (TypeBox) — query: `TesseractModel.eventsQuery`
- **2.** `[Sequence]` Define `remoteAddr`, `encoder`, `peerId`, `closed`, `keepAliveTimer`, `stream`
  ```typescript
  const remoteAddr = ( server as { requestIP?: (req: Request) => { address?: string } | null } | null )?.requestIP?.(request)?.address ?? null
  const encoder = new TextEncoder()
  let peerId: string | null = null
  let closed = false
  let keepAliveTimer: ReturnType<typeof setInterval> | null = null
  const stream = new ReadableStream<Uint8Array>({ async start(controller) { const cleanup = async () => { if (closed) return closed = true if (keepAliveTimer) { clearInterval(keepAliveTimer) ...
  ```
- **3.** `[Return]`  — `new Response(stream, { headers: { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive", }, })`

### `POST /tesseract/signal` (L9)

- **1.** `[Sequence]` Validates request input (TypeBox) — body: `TesseractModel.signalBody`
- **2.** `[Sequence]` Calls `tesseractServ.verifySseSignalAccess` and stores result as `allowed`
- **3.** `[If]` `!allowed`
  - **3.1.** `[Error]` Throws `Unauthorized` (HTTP 401) — 'Invalid Tesseract peer credentials'
- **4.** `[Sequence]` Calls `tesseractServ.handleClientSignal`
- **5.** `[Return]` 
  ```json
  {
    "ok": true
  }
  ```

## Exported Types, Methods & Algorithms

### `const tesseractController` (L9)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [constants.ts](../../../constants.md) ([[constants]]) — `HTTP_STATUS`
- [apps/tesseract/constants.ts](../constants.md) ([[apps/tesseract/constants]]) — `TESSERACT`
- [core/plugins/session.ts](../../../core/plugins/session.md) ([[core/plugins/session]]) — `session`
- [core/errors/http-errors.ts](../../../core/errors/http-errors.md) ([[core/errors/http-errors]]) — `Unauthorized`
- `apps/tesseract/signaling/tesseract.model.ts` — `TesseractModel`
- [apps/tesseract/signaling/tesseract.serv.ts](./tesseract.serv.md) ([[apps/tesseract/signaling/tesseract.serv]]) — `tesseractServ`

### External / Workspace Packages
- `elysia` — `Elysia`

### Called By / Imported By
- [apps/index.ts](../../index.md) ([[apps/index]]) — `tesseractController`
