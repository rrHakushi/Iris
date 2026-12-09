# tesseract.store.ts

- **Source**: [`apps/tesseract/signaling/tesseract.store.ts`](../../../../../../../apps/elysia/src/apps/tesseract/signaling/tesseract.store.ts)
- **Layer / Role**: Module / Helper

## Exported Types, Methods & Algorithms

### `interface BusEnvelope` (L3)

### `interface TesseractStore` (L10)

### `function getRoomPeersKey` (L23)

- **1.** `[Return]`  — ``tesseract:room:${roomId}:peers``

### `function getPeerAliveKey` (L27)

- **1.** `[Return]`  — ``tesseract:peer:${peerId}:alive``

### `function getSseSecretKey` (L31)

- **1.** `[Return]`  — ``tesseract:peer:${peerId}:sse``

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- _None_

### External / Workspace Packages
- `@NamelessLiberty/shared` — `TesseractPeer`, `TesseractServerEvent`

### Called By / Imported By
- [apps/tesseract/signaling/memory-tesseract.store.ts](./memory-tesseract.store.md) ([[apps/tesseract/signaling/memory-tesseract.store]]) — `BusEnvelope`, `TesseractStore`
- [apps/tesseract/signaling/redis-tesseract.store.ts](./redis-tesseract.store.md) ([[apps/tesseract/signaling/redis-tesseract.store]]) — `getPeerAliveKey`, `getRoomPeersKey`, `getSseSecretKey`
- [apps/tesseract/signaling/redis-tesseract.store.ts](./redis-tesseract.store.md) ([[apps/tesseract/signaling/redis-tesseract.store]]) — `BusEnvelope`, `TesseractStore`
- [apps/tesseract/signaling/tesseract.serv.ts](./tesseract.serv.md) ([[apps/tesseract/signaling/tesseract.serv]]) — `BusEnvelope`, `TesseractStore`
