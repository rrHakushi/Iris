import { HTTP_STATUS } from "../../../constants"
import { Elysia } from "elysia"
import { session } from "../../../core/plugins/session"
import { KiroshiHistoryModel } from "./history.model"
import { KiroshiHistoryServ } from "./history.serv"

export const kiroshiHistory = new Elysia({ prefix: "/kiroshi/history" })
  .use(session())

  // --- 1. GET /kiroshi/history (Get user web search history) ---
  .get(
    "/",
    {
      query: KiroshiHistoryModel.historyQuery,
      detail: {
        summary: "Get decrypted web search history for the authenticated user",
        tags: ["Kiroshi History"],
      },
      response: {
        [HTTP_STATUS.OK]: KiroshiHistoryModel.historyResponse,
        [HTTP_STATUS.UNAUTHORIZED]: KiroshiHistoryModel.unauthorizedError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: KiroshiHistoryModel.validationError,
      },
    },
    async ({ query, session: userSession }) => {
      const user = userSession.requireUser()
      return await KiroshiHistoryServ.getHistory(user.id, query)
    }
  )

  // --- 2. POST /kiroshi/history/track (Track clicked site, image, or video) ---
  .post(
    "/track",
    {
      body: KiroshiHistoryModel.trackClickBody,
      detail: {
        summary: "Track clicked site or media link in search history",
        tags: ["Kiroshi History"],
      },
      response: {
        [HTTP_STATUS.OK]: KiroshiHistoryModel.trackClickResponse,
        [HTTP_STATUS.UNAUTHORIZED]: KiroshiHistoryModel.unauthorizedError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: KiroshiHistoryModel.validationError,
      },
    },
    async ({ body, session: userSession }) => {
      const user = userSession.requireUser()
      return await KiroshiHistoryServ.recordClick(user.id, body)
    }
  )

  // --- 2. DELETE /kiroshi/history (Clear all search history or by query ?id=) ---
  .delete(
    "/",
    {
      query: KiroshiHistoryModel.historyDeleteQuery,
      detail: {
        summary:
          "Clear all user search history or delete specific entry if query ?id is provided",
        tags: ["Kiroshi History"],
      },
      response: {
        [HTTP_STATUS.OK]: KiroshiHistoryModel.deleteHistoryResponse,
        [HTTP_STATUS.UNAUTHORIZED]: KiroshiHistoryModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: KiroshiHistoryModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: KiroshiHistoryModel.validationError,
      },
    },
    async ({ query, session: userSession }) => {
      const user = userSession.requireUser()
      if (query?.id) {
        return await KiroshiHistoryServ.deleteHistoryItem(user.id, query.id)
      }
      return await KiroshiHistoryServ.clearHistory(user.id)
    }
  )

  // --- 3. DELETE /kiroshi/history/:id (Delete individual search history item) ---
  .delete(
    "/:id",
    {
      params: KiroshiHistoryModel.historyParam,
      detail: {
        summary: "Delete individual search history item by ID",
        tags: ["Kiroshi History"],
      },
      response: {
        [HTTP_STATUS.OK]: KiroshiHistoryModel.deleteHistoryResponse,
        [HTTP_STATUS.UNAUTHORIZED]: KiroshiHistoryModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: KiroshiHistoryModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: KiroshiHistoryModel.validationError,
      },
    },
    async ({ params, session: userSession }) => {
      const user = userSession.requireUser()
      return await KiroshiHistoryServ.deleteHistoryItem(user.id, params.id)
    }
  )

export default kiroshiHistory
