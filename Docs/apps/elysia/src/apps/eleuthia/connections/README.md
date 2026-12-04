# src/apps/eleuthia/connections

## Modules

| Module | Role | Routes | Exports |
| :--- | :--- | :--- | :--- |
| [connection-sync-provider.queue.ts](./connection-sync-provider.queue.md) ([[apps/eleuthia/connections/connection-sync-provider.queue]]) | BullMQ Queue Manager | 0 | `ConnectionSyncProviderQueue` |
| [connection-sync.queue.ts](./connection-sync.queue.md) ([[apps/eleuthia/connections/connection-sync.queue]]) | BullMQ Queue Manager | 0 | `SYNC_PROVIDERS`, `isProviderSupportedForMediaType`, `EnqueueSyncOptions`, `getConnectionSyncQueue` |
| [connection-sync.wrk.ts](./connection-sync.wrk.md) ([[apps/eleuthia/connections/connection-sync.wrk]]) | BullMQ Background Worker | 0 | `ConnectionSyncJobData`, `PROVIDER_DISPLAY_NAMES`, `PROVIDER_WORKER_CONFIGS`, `ProcessConnectionSyncJobDeps` |
| [connections.ctrl.ts](./connections.ctrl.md) ([[apps/eleuthia/connections/connections.ctrl]]) | Controller (HTTP / WS Routes) | 12 | `eleuthiaConnections` |
| [connections.serv.ts](./connections.serv.md) ([[apps/eleuthia/connections/connections.serv]]) | Service (Business Logic) | 0 | `EleuthiaConnectionsServ` |
