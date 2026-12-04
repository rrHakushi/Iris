# redis-tesseract.store.ts

- **Source**: [`apps/tesseract/signaling/redis-tesseract.store.ts`](../../../../../../../apps/elysia/src/apps/tesseract/signaling/redis-tesseract.store.ts)
- **Layer / Role**: Module / Helper

## Exported Types, Methods & Algorithms

### `class RedisTesseractStore` (L17)

#### `constructor(redisConfig, onBus)` (L22)

- **1.** `[Sequence]` Calls `buildRedisUrl` and stores result as `url`
- **2.** `[Sequence]` Define `options`
  ```typescript
  const options = { maxRetries: 3 }
  ```
- **3.** `[Sequence]` Assign `this.pub`
  ```typescript
  this.pub = new RedisClient(url, options)
  ```
- **4.** `[Sequence]` Assign `this.sub`
  ```typescript
  this.sub = new RedisClient(url, options)
  ```
- **5.** `[Sequence]` Assign `this.pub.onclose`
  ```typescript
  this.pub.onclose = (err) => { if (err) { console.warn(`Tesseract Redis pub error: ${err.message}`) } }
  ```
- **6.** `[Sequence]` Assign `this.sub.onclose`
  ```typescript
  this.sub.onclose = (err) => { if (err) { console.warn(`Tesseract Redis sub error: ${err.message}`) } }
  ```
- **7.** `[Sequence]` Assign `this.subReady`
  ```typescript
  this.subReady = this.sub .subscribe(REDIS_BUS_CHANNEL, (message, channel) => { if (channel !== REDIS_BUS_CHANNEL) return try { const envelope = JSON.parse(message) as BusEnvelope onBus(envelope) } catch { ...
  ```

#### `putPeer(roomId, peer)`: `Promise<void>` (L61)

- **1.** `[Sequence]` Calls `getRoomPeersKey` and stores result as `peersKey`
- **2.** `[Sequence]` Calls `Promise.all`

#### `getPeer(roomId, peerId)`: `Promise<TesseractPeer | null>` (L66)

- **1.** `[Sequence]` Calls `this.pub.hget` and stores result as `raw`
- **2.** `[If]` `!raw`
  - **2.1.** `[Return]`  — `null`
- **3.** `[Try]` Try block
  - **3.1.** `[Return]`  — `JSON.parse(raw) as TesseractPeer`
- **4.** `[Catch]` Catch (`err`)
  - **4.1.** `[Return]`  — `null`

#### `getPeerRoomId(peerId)`: `Promise<string | null>` (L76)

- **1.** `[Return]`  — `await this.pub.get(getPeerAliveKey(peerId))`

#### `removePeer(roomId, peerId)`: `Promise<void>` (L80)

- **1.** `[Sequence]` Calls `Promise.all`

#### `refreshPeerAlive(peerId, roomId)`: `Promise<void>` (L84)

- **1.** `[Sequence]` Calls `Promise.all`

#### `listAlivePeers(roomId)`: `Promise<{ alive: TesseractPeer[]; prunedPeerIds: string[] }>` (L88)

- **1.** `[Sequence]` Calls `getRoomPeersKey` and stores result as `peersKey`
- **2.** `[Sequence]` Calls `this.pub.hgetall` and stores result as `rawEntries`
- **3.** `[Sequence]` Calls `Object.keys` and stores result as `peerIds`
- **4.** `[If]` `peerIds.length === 0`
  - **4.1.** `[Return]` 
    ```json
    {
      "alive": [],
      "prunedPeerIds": []
    }
    ```
- **5.** `[Sequence]` Calls `Promise.all` and stores result as `existsRes`
- **6.** `[Sequence]` Define `alive`, `prunedPeerIds`
  ```typescript
  const alive: TesseractPeer[] = []
  const prunedPeerIds: string[] = []
  ```
- **7.** `[Loop]` Loop `i < peerIds.length`
  - **7.1.** `[Sequence]` Define `peerId`
    ```typescript
    const peerId = peerIds[i]!
    ```
  - **7.2.** `[Sequence]` Calls `Boolean` and stores result as `isAlive`
  - **7.3.** `[If]` `!isAlive`
  - **7.4.** `[Try]` Try block
  - **7.5.** `[Catch]` Catch (`err`)
- **8.** `[If]` `prunedPeerIds.length > 0`
  - **8.1.** `[Sequence]` Define `[first, ...rest]`
    ```typescript
    const [first, ...rest] = prunedPeerIds
    ```
  - **8.2.** `[Sequence]` Calls `this.pub.hdel`
- **9.** `[Return]` 
  ```json
  {
    "alive": "<alive>",
    "prunedPeerIds": "<prunedPeerIds>"
  }
  ```

#### `setSseSecret(peerId, secret)`: `Promise<void>` (L121)

- **1.** `[Sequence]` Calls `this.pub.set`

#### `getSseSecret(peerId)`: `Promise<string | null>` (L125)

- **1.** `[Return]`  — `await this.pub.get(getSseSecretKey(peerId))`

#### `deleteSseSecret(peerId)`: `Promise<void>` (L129)

- **1.** `[Sequence]` Calls `this.pub.del`

#### `publishBus(envelope)`: `Promise<void>` (L133)

- **1.** `[Sequence]` Calls `this.pub.publish`

#### `disconnect()`: `Promise<void>` (L138)

- **1.** `[Try]` Try block
  - **1.1.** `[Sequence]` Calls `this.sub.unsubscribe`
- **2.** `[Catch]` Catch (`err`)
- **3.** `[Try]` Try block
  - **3.1.** `[Sequence]` Calls `this.pub.close`
  - **3.2.** `[Sequence]` Calls `this.sub.close`
- **4.** `[Catch]` Catch (`err`)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [apps/tesseract/constants.ts](../constants.md) ([[apps/tesseract/constants]]) — `CACHE_TTL`
- [apps/tesseract/signaling/tesseract.store.ts](./tesseract.store.md) ([[apps/tesseract/signaling/tesseract.store]]) — `getPeerAliveKey`, `getRoomPeersKey`, `getSseSecretKey`
- [apps/tesseract/signaling/tesseract.store.ts](./tesseract.store.md) ([[apps/tesseract/signaling/tesseract.store]]) — `BusEnvelope`, `TesseractStore`

### External / Workspace Packages
- `bun` — `RedisClient`
- `@NamelessLiberty/shared` — `TesseractPeer`

### Called By / Imported By
- [apps/tesseract/signaling/tesseract.serv.ts](./tesseract.serv.md) ([[apps/tesseract/signaling/tesseract.serv]]) — `RedisTesseractStore`
