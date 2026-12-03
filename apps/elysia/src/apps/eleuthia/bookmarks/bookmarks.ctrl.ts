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
        200: EleuthiaBookmarksModel.listBookmarksResponse,
        401: EleuthiaBookmarksModel.unauthorizedError,
        422: EleuthiaBookmarksModel.validationError,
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
        200: EleuthiaBookmarksModel.putBookmarksResponse,
        401: EleuthiaBookmarksModel.unauthorizedError,
        422: EleuthiaBookmarksModel.validationError,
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
        200: EleuthiaBookmarksModel.createBookmarkResponse,
        400: EleuthiaBookmarksModel.badRequestError,
        401: EleuthiaBookmarksModel.unauthorizedError,
        422: EleuthiaBookmarksModel.validationError,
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
        200: EleuthiaBookmarksModel.updateBookmarkResponse,
        400: EleuthiaBookmarksModel.badRequestError,
        401: EleuthiaBookmarksModel.unauthorizedError,
        403: EleuthiaBookmarksModel.forbiddenError,
        404: EleuthiaBookmarksModel.notFoundError,
        422: EleuthiaBookmarksModel.validationError,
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
        200: EleuthiaBookmarksModel.deleteBookmarkResponse,
        401: EleuthiaBookmarksModel.unauthorizedError,
        403: EleuthiaBookmarksModel.forbiddenError,
        404: EleuthiaBookmarksModel.notFoundError,
        422: EleuthiaBookmarksModel.validationError,
      },
    },
    async ({ params, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaBookmarksServ.deleteBookmark(user, params.bookmarkId)
    }
  )

export default eleuthiaBookmarks
