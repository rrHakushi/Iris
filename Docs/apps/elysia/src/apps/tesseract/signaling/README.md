# src/apps/tesseract/signaling

## Modules

| Module | Role | Routes | Exports |
| :--- | :--- | :--- | :--- |
| [memory-tesseract.store.ts](./memory-tesseract.store.md) ([[apps/tesseract/signaling/memory-tesseract.store]]) | Module / Helper | 0 | `MemoryTesseractStore` |
| [redis-tesseract.store.ts](./redis-tesseract.store.md) ([[apps/tesseract/signaling/redis-tesseract.store]]) | Module / Helper | 0 | `RedisTesseractStore` |
| [tesseract.ctrl.ts](./tesseract.ctrl.md) ([[apps/tesseract/signaling/tesseract.ctrl]]) | Controller (HTTP / WS Routes) | 4 | `tesseractController` |
| [tesseract.serv.ts](./tesseract.serv.md) ([[apps/tesseract/signaling/tesseract.serv]]) | Service (Business Logic) | 0 | `TesseractPeerTransport`, `isPrivateLanOrigin`, `extractClientIp`, `resolveLanLobbyId` |
| [tesseract.store.ts](./tesseract.store.md) ([[apps/tesseract/signaling/tesseract.store]]) | Module / Helper | 0 | `BusEnvelope`, `TesseractStore`, `getRoomPeersKey`, `getPeerAliveKey` |
