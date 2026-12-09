# memory-tesseract.store.ts

- **Source**: [`apps/tesseract/signaling/memory-tesseract.store.ts`](../../../../../../../apps/elysia/src/apps/tesseract/signaling/memory-tesseract.store.ts)
- **Layer / Role**: Module / Helper

## Exported Types, Methods & Algorithms

### `class MemoryTesseractStore` (L7)

#### `constructor(onBus)` (L13)

- **1.** `[Sequence]` Assign `this.onBus`
  ```typescript
  this.onBus = onBus
  ```

#### `reset()` (L17)

- **1.** `[Sequence]` Calls `this.roomPeers.clear`
- **2.** `[Sequence]` Calls `this.alivePeers.clear`
- **3.** `[Sequence]` Calls `this.sseSecrets.clear`

#### `putPeer(roomId, peer)`: `Promise<void>` (L23)

- **1.** `[Sequence]` Calls `this.roomPeers.get` and stores result as `map`
- **2.** `[If]` `!map`
  - **2.1.** `[Sequence]` Assign `map`
    ```typescript
    map = new Map()
    ```
  - **2.2.** `[Sequence]` Calls `this.roomPeers.set`
- **3.** `[Sequence]` Calls `map.set`
- **4.** `[Sequence]` Calls `this.refreshPeerAlive`

#### `getPeer(roomId, peerId)`: `Promise<TesseractPeer | null>` (L33)

- **1.** `[Return]`  — `this.roomPeers.get(roomId)?.get(peerId) ?? null`

#### `getPeerRoomId(peerId)`: `Promise<string | null>` (L37)

- **1.** `[Sequence]` Calls `this.alivePeers.get` and stores result as `entry`
- **2.** `[If]` `!entry || entry.expiresAt <= Date.now()`
  - **2.1.** `[Return]`  — `null`
- **3.** `[Return]`  — `entry.roomId`

#### `removePeer(roomId, peerId)`: `Promise<void>` (L43)

- **1.** `[Sequence]` Calls `this.roomPeers.get` and stores result as `map`
- **2.** `[If]` `map`
  - **2.1.** `[Sequence]` Calls `map.delete`
  - **2.2.** `[If]` `map.size === 0`
    - **2.2.1.** `[Sequence]` Calls `this.roomPeers.delete`
- **3.** `[Sequence]` Calls `this.alivePeers.delete`
- **4.** `[Sequence]` Calls `this.sseSecrets.delete`

#### `refreshPeerAlive(peerId, roomId)`: `Promise<void>` (L55)

- **1.** `[Sequence]` Calls `this.alivePeers.set`

#### `listAlivePeers(roomId)`: `Promise<{ alive: TesseractPeer[]; prunedPeerIds: string[] }>` (L62)

- **1.** `[Sequence]` Calls `this.roomPeers.get` and stores result as `map`
- **2.** `[If]` `!map || map.size === 0`
  - **2.1.** `[Return]` 
    ```json
    {
      "alive": [],
      "prunedPeerIds": []
    }
    ```
- **3.** `[Sequence]` Calls `Date.now` and stores result as `now`
- **4.** `[Sequence]` Define `alive`, `prunedPeerIds`
  ```typescript
  const alive: TesseractPeer[] = []
  const prunedPeerIds: string[] = []
  ```
- **5.** `[Loop]` Iterate `const [peerId, peer]` over `map.entries()`
  - **5.1.** `[Sequence]` Calls `this.alivePeers.get` and stores result as `entry`
  - **5.2.** `[If]` `!entry || entry.expiresAt <= now`
    - **5.2.1.** `[Sequence]` Calls `map.delete`
    - **5.2.2.** `[Sequence]` Calls `this.alivePeers.delete`
  - **5.3.** `[Else]` Otherwise
- **6.** `[Return]` 
  ```json
  {
    "alive": "<alive>",
    "prunedPeerIds": "<prunedPeerIds>"
  }
  ```

#### `setSseSecret(peerId, secret)`: `Promise<void>` (L84)

- **1.** `[Sequence]` Calls `this.sseSecrets.set`

#### `getSseSecret(peerId)`: `Promise<string | null>` (L88)

- **1.** `[Return]`  — `this.sseSecrets.get(peerId) ?? null`

#### `deleteSseSecret(peerId)`: `Promise<void>` (L92)

- **1.** `[Sequence]` Calls `this.sseSecrets.delete`

#### `publishBus(envelope)`: `Promise<void>` (L96)

- **1.** `[Sequence]` Calls `this.onBus`

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [apps/tesseract/constants.ts](../constants.md) ([[apps/tesseract/constants]]) — `TIME`
- [apps/tesseract/signaling/tesseract.store.ts](./tesseract.store.md) ([[apps/tesseract/signaling/tesseract.store]]) — `BusEnvelope`, `TesseractStore`

### External / Workspace Packages
- `@NamelessLiberty/shared` — `TesseractPeer`

### Called By / Imported By
- [apps/tesseract/signaling/tesseract.serv.ts](./tesseract.serv.md) ([[apps/tesseract/signaling/tesseract.serv]]) — `MemoryTesseractStore`
