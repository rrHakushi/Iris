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
        200: EleuthiaNotificationsModel.listNotificationsResponse,
        401: EleuthiaNotificationsModel.unauthorizedError,
        422: EleuthiaNotificationsModel.validationError,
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
        200: EleuthiaNotificationsModel.deleteNotificationsResponse,
        401: EleuthiaNotificationsModel.unauthorizedError,
        422: EleuthiaNotificationsModel.validationError,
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
        200: EleuthiaNotificationsModel.readAllResponse,
        401: EleuthiaNotificationsModel.unauthorizedError,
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
        200: EleuthiaNotificationsModel.readSingleResponse,
        401: EleuthiaNotificationsModel.unauthorizedError,
        404: EleuthiaNotificationsModel.notFoundError,
        422: EleuthiaNotificationsModel.validationError,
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
        200: EleuthiaNotificationsModel.actionResponse,
        400: EleuthiaNotificationsModel.badRequestError,
        401: EleuthiaNotificationsModel.unauthorizedError,
        404: EleuthiaNotificationsModel.notFoundError,
        422: EleuthiaNotificationsModel.validationError,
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
        200: EleuthiaNotificationsModel.singleNotificationResponse,
        401: EleuthiaNotificationsModel.unauthorizedError,
        404: EleuthiaNotificationsModel.notFoundError,
        422: EleuthiaNotificationsModel.validationError,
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
        200: EleuthiaNotificationsModel.deleteSingleNotificationResponse,
        401: EleuthiaNotificationsModel.unauthorizedError,
        404: EleuthiaNotificationsModel.notFoundError,
        422: EleuthiaNotificationsModel.validationError,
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
