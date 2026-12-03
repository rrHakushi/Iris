import { HTTP_STATUS } from "../../../constants"
import { Elysia } from "elysia"
import { session } from "../../../core/plugins/session"
import { EleuthiaBookmarksModel } from "./bookmarks.model"
import { EleuthiaBookmarksServ } from "./bookmarks.serv"

export const eleuthiaBookmarks = new Elysia({ prefix: "/eleuthia/bookmarks" })
  .use(session())

  // --- 1. GET /eleuthia/bookmarks (Get user bookmarks - 10 per page default) ---
  .get(
    "/",
    {
      query: EleuthiaBookmarksModel.listBookmarksQuery,
      detail: {
        summary: "Get user bookmarks with pagination (10 per page default)",
        tags: ["Eleuthia Bookmarks"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaBookmarksModel.listBookmarksResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaBookmarksModel.unauthorizedError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaBookmarksModel.validationError,
      },
    },
    async ({ query, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaBookmarksServ.getBookmarks(user.id, query)
    }
  )

  // --- 2. PUT /eleuthia/bookmarks (Reorder and batch-update bookmarks) ---
  .put(
    "/",
    {
      body: EleuthiaBookmarksModel.putBookmarksBody,
      detail: {
        summary: "Reorder and batch-update bookmarks for current user",
        tags: ["Eleuthia Bookmarks"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaBookmarksModel.putBookmarksResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaBookmarksModel.unauthorizedError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaBookmarksModel.validationError,
      },
    },
    async ({ body, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaBookmarksServ.putBookmarks(user.id, body)
    }
  )

  // --- 3. POST /eleuthia/bookmarks (Create bookmark) ---
  .post(
    "/",
    {
      body: EleuthiaBookmarksModel.createBookmarkBody,
      detail: {
        summary: "Create bookmark for current user",
        tags: ["Eleuthia Bookmarks"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaBookmarksModel.createBookmarkResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaBookmarksModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaBookmarksModel.unauthorizedError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaBookmarksModel.validationError,
      },
    },
    async ({ body, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaBookmarksServ.createBookmark(user.id, body)
    }
  )

  // --- 3. PATCH /eleuthia/bookmarks/:bookmarkId (Update bookmark) ---
  .patch(
    "/:bookmarkId",
    {
      params: EleuthiaBookmarksModel.bookmarkParam,
      body: EleuthiaBookmarksModel.updateBookmarkBody,
      detail: {
        summary: "Update bookmark strictly by bookmark ID (UUID)",
        tags: ["Eleuthia Bookmarks"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaBookmarksModel.updateBookmarkResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaBookmarksModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaBookmarksModel.unauthorizedError,
        [HTTP_STATUS.FORBIDDEN]: EleuthiaBookmarksModel.forbiddenError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaBookmarksModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaBookmarksModel.validationError,
      },
    },
    async ({ params, body, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaBookmarksServ.updateBookmark(
        user,
        params.bookmarkId,
        body
      )
    }
  )

  // --- 4. DELETE /eleuthia/bookmarks/:bookmarkId (Delete bookmark) ---
  .delete(
    "/:bookmarkId",
    {
      params: EleuthiaBookmarksModel.bookmarkParam,
      detail: {
        summary: "Delete bookmark strictly by bookmark ID (UUID)",
        tags: ["Eleuthia Bookmarks"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaBookmarksModel.deleteBookmarkResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaBookmarksModel.unauthorizedError,
        [HTTP_STATUS.FORBIDDEN]: EleuthiaBookmarksModel.forbiddenError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaBookmarksModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaBookmarksModel.validationError,
      },
    },
    async ({ params, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaBookmarksServ.deleteBookmark(user, params.bookmarkId)
    }
  )

export default eleuthiaBookmarks
