# notifications.ctrl.ts

- **Source**: [`apps/eleuthia/notifications/notifications.ctrl.ts`](../../../../../../../apps/elysia/src/apps/eleuthia/notifications/notifications.ctrl.ts)
- **Layer / Role**: Controller (HTTP / WS Routes)

## HTTP / WebSocket Routes & Algorithms

| Method | Path | Summary | Tags | Request Schemas | Responses | Calls |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/eleuthia/notifications/` | Get paginated encrypted notifications for authenticated user (10 per page default) | Eleuthia Notifications | query: `EleuthiaNotificationsModel.listNotificationsQuery` | `200`: `EleuthiaNotificationsModel.listNotificationsResponse`<br>`401`: `EleuthiaNotificationsModel.unauthorizedError`<br>`422`: `EleuthiaNotificationsModel.validationError` | `EleuthiaNotificationsServ.listNotifications` |
| `DELETE` | `/eleuthia/notifications/` | Delete all (or only read) notifications for authenticated user | Eleuthia Notifications | query: `EleuthiaNotificationsModel.deleteNotificationsQuery` | `200`: `EleuthiaNotificationsModel.deleteNotificationsResponse`<br>`401`: `EleuthiaNotificationsModel.unauthorizedError`<br>`422`: `EleuthiaNotificationsModel.validationError` | `EleuthiaNotificationsServ.deleteAllNotifications` |
| `POST` | `/eleuthia/notifications/read` | Mark all unread notifications as read for authenticated user | Eleuthia Notifications | — | `200`: `EleuthiaNotificationsModel.readAllResponse`<br>`401`: `EleuthiaNotificationsModel.unauthorizedError` | `EleuthiaNotificationsServ.markAllRead` |
| `POST` | `/eleuthia/notifications/:notificationId/read` | Mark a single notification as read strictly by notification ID (UUID) | Eleuthia Notifications | params: `EleuthiaNotificationsModel.notificationParam` | `200`: `EleuthiaNotificationsModel.readSingleResponse`<br>`401`: `EleuthiaNotificationsModel.unauthorizedError`<br>`404`: `EleuthiaNotificationsModel.notFoundError`<br>`422`: `EleuthiaNotificationsModel.validationError` | `EleuthiaNotificationsServ.markNotificationRead` |
| `POST` | `/eleuthia/notifications/:notificationId/action` | Execute an interactive action on a notification strictly by notification ID (UUID) | Eleuthia Notifications | params: `EleuthiaNotificationsModel.notificationParam`<br>body: `EleuthiaNotificationsModel.actionBody` | `200`: `EleuthiaNotificationsModel.actionResponse`<br>`400`: `EleuthiaNotificationsModel.badRequestError`<br>`401`: `EleuthiaNotificationsModel.unauthorizedError`<br>`404`: `EleuthiaNotificationsModel.notFoundError`<br>`422`: `EleuthiaNotificationsModel.validationError` | `EleuthiaNotificationsServ.executeNotificationAction` |
| `GET` | `/eleuthia/notifications/:notificationId` | Get single encrypted notification details strictly by notification ID (UUID) | Eleuthia Notifications | params: `EleuthiaNotificationsModel.notificationParam` | `200`: `EleuthiaNotificationsModel.singleNotificationResponse`<br>`401`: `EleuthiaNotificationsModel.unauthorizedError`<br>`404`: `EleuthiaNotificationsModel.notFoundError`<br>`422`: `EleuthiaNotificationsModel.validationError` | `EleuthiaNotificationsServ.getNotification` |
| `DELETE` | `/eleuthia/notifications/:notificationId` | Delete single notification strictly by notification ID (UUID) | Eleuthia Notifications | params: `EleuthiaNotificationsModel.notificationParam` | `200`: `EleuthiaNotificationsModel.deleteSingleNotificationResponse`<br>`401`: `EleuthiaNotificationsModel.unauthorizedError`<br>`404`: `EleuthiaNotificationsModel.notFoundError`<br>`422`: `EleuthiaNotificationsModel.validationError` | `EleuthiaNotificationsServ.deleteNotification` |

### `GET /eleuthia/notifications/` (L6)

- **1.** `[Sequence]` Validates request input (TypeBox) — query: `EleuthiaNotificationsModel.listNotificationsQuery`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaNotificationsServ.listNotifications(user.id, query)`

### `DELETE /eleuthia/notifications/` (L6)

- **1.** `[Sequence]` Validates request input (TypeBox) — query: `EleuthiaNotificationsModel.deleteNotificationsQuery`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaNotificationsServ.deleteAllNotifications(user.id, query)`

### `POST /eleuthia/notifications/read` (L6)

- **1.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **2.** `[Return]`  — `await EleuthiaNotificationsServ.markAllRead(user.id)`

### `POST /eleuthia/notifications/:notificationId/read` (L6)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaNotificationsModel.notificationParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaNotificationsServ.markNotificationRead(user.id, params.notificationId)`

### `POST /eleuthia/notifications/:notificationId/action` (L6)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaNotificationsModel.notificationParam`, body: `EleuthiaNotificationsModel.actionBody`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaNotificationsServ.executeNotificationAction(user.id, params.notificationId, body)`

### `GET /eleuthia/notifications/:notificationId` (L6)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaNotificationsModel.notificationParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaNotificationsServ.getNotification(user.id, params.notificationId)`

### `DELETE /eleuthia/notifications/:notificationId` (L6)

- **1.** `[Sequence]` Validates request input (TypeBox) — params: `EleuthiaNotificationsModel.notificationParam`
- **2.** `[Sequence]` Calls `userSession.requireUser` and stores result as `user`
- **3.** `[Return]`  — `await EleuthiaNotificationsServ.deleteNotification(user.id, params.notificationId)`

## Exported Types, Methods & Algorithms

### `const eleuthiaNotifications` (L6)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- [core/plugins/session.ts](../../../core/plugins/session.md) ([[core/plugins/session]]) — `session`
- `apps/eleuthia/notifications/notifications.model.ts` — `EleuthiaNotificationsModel`
- [apps/eleuthia/notifications/notifications.serv.ts](./notifications.serv.md) ([[apps/eleuthia/notifications/notifications.serv]]) — `EleuthiaNotificationsServ`

### External / Workspace Packages
- `elysia` — `Elysia`

### Called By / Imported By
- [apps/controllers.generated.ts](../../controllers.generated.md) ([[apps/controllers.generated]]) — `_ctrl_26`
