import { HTTP_STATUS } from "../../../constants"
import { Elysia } from "elysia"
import { session } from "../../../core/plugins/session"
import { EleuthiaNotificationsModel } from "./notifications.model"
import { EleuthiaNotificationsServ } from "./notifications.serv"

export const eleuthiaNotifications = new Elysia({
  prefix: "/eleuthia/notifications",
})
  .use(session())

  // --- 1. GET /eleuthia/notifications (Get notifications - 10 per page default) ---
  .get(
    "/",
    {
      query: EleuthiaNotificationsModel.listNotificationsQuery,
      detail: {
        summary:
          "Get paginated encrypted notifications for authenticated user (10 per page default)",
        tags: ["Eleuthia Notifications"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaNotificationsModel.listNotificationsResponse,
        [HTTP_STATUS.UNAUTHORIZED]:
          EleuthiaNotificationsModel.unauthorizedError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaNotificationsModel.validationError,
      },
    },
    async ({ query, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaNotificationsServ.listNotifications(user.id, query)
    }
  )

  // --- 2. DELETE /eleuthia/notifications (Delete all notifications) ---
  .delete(
    "/",
    {
      query: EleuthiaNotificationsModel.deleteNotificationsQuery,
      detail: {
        summary:
          "Delete all (or only read) notifications for authenticated user",
        tags: ["Eleuthia Notifications"],
      },
      response: {
        [HTTP_STATUS.OK]:
          EleuthiaNotificationsModel.deleteNotificationsResponse,
        [HTTP_STATUS.UNAUTHORIZED]:
          EleuthiaNotificationsModel.unauthorizedError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaNotificationsModel.validationError,
      },
    },
    async ({ query, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaNotificationsServ.deleteAllNotifications(
        user.id,
        query
      )
    }
  )

  // --- 3. POST /eleuthia/notifications/read (Mark all notifications as read) ---
  .post(
    "/read",
    {
      detail: {
        summary: "Mark all unread notifications as read for authenticated user",
        tags: ["Eleuthia Notifications"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaNotificationsModel.readAllResponse,
        [HTTP_STATUS.UNAUTHORIZED]:
          EleuthiaNotificationsModel.unauthorizedError,
      },
    },
    async ({ session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaNotificationsServ.markAllRead(user.id)
    }
  )

  // --- 4. POST /eleuthia/notifications/:notificationId/read (Mark single notification as read) ---
  .post(
    "/:notificationId/read",
    {
      params: EleuthiaNotificationsModel.notificationParam,
      detail: {
        summary:
          "Mark a single notification as read strictly by notification ID (UUID)",
        tags: ["Eleuthia Notifications"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaNotificationsModel.readSingleResponse,
        [HTTP_STATUS.UNAUTHORIZED]:
          EleuthiaNotificationsModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaNotificationsModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaNotificationsModel.validationError,
      },
    },
    async ({ params, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaNotificationsServ.markNotificationRead(
        user.id,
        params.notificationId
      )
    }
  )

  // --- 5. POST /eleuthia/notifications/:notificationId/action (Execute action on notification) ---
  .post(
    "/:notificationId/action",
    {
      params: EleuthiaNotificationsModel.notificationParam,
      body: EleuthiaNotificationsModel.actionBody,
      detail: {
        summary:
          "Execute an interactive action on a notification strictly by notification ID (UUID)",
        tags: ["Eleuthia Notifications"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaNotificationsModel.actionResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaNotificationsModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]:
          EleuthiaNotificationsModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaNotificationsModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaNotificationsModel.validationError,
      },
    },
    async ({ params, body, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaNotificationsServ.executeNotificationAction(
        user.id,
        params.notificationId,
        body
      )
    }
  )

  // --- 6. GET /eleuthia/notifications/:notificationId (Get single notification details) ---
  .get(
    "/:notificationId",
    {
      params: EleuthiaNotificationsModel.notificationParam,
      detail: {
        summary:
          "Get single encrypted notification details strictly by notification ID (UUID)",
        tags: ["Eleuthia Notifications"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaNotificationsModel.singleNotificationResponse,
        [HTTP_STATUS.UNAUTHORIZED]:
          EleuthiaNotificationsModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaNotificationsModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaNotificationsModel.validationError,
      },
    },
    async ({ params, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaNotificationsServ.getNotification(
        user.id,
        params.notificationId
      )
    }
  )

  // --- 7. DELETE /eleuthia/notifications/:notificationId (Delete single notification) ---
  .delete(
    "/:notificationId",
    {
      params: EleuthiaNotificationsModel.notificationParam,
      detail: {
        summary:
          "Delete single notification strictly by notification ID (UUID)",
        tags: ["Eleuthia Notifications"],
      },
      response: {
        [HTTP_STATUS.OK]:
          EleuthiaNotificationsModel.deleteSingleNotificationResponse,
        [HTTP_STATUS.UNAUTHORIZED]:
          EleuthiaNotificationsModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaNotificationsModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaNotificationsModel.validationError,
      },
    },
    async ({ params, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaNotificationsServ.deleteNotification(
        user.id,
        params.notificationId
      )
    }
  )

export default eleuthiaNotifications
