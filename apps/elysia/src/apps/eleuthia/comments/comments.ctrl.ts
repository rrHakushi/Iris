import { HTTP_STATUS } from "../../../constants"
import { Elysia } from "elysia"
import { session } from "../../../core/plugins/session"
import { EleuthiaCommentsModel } from "./comments.model"
import { EleuthiaCommentsServ } from "./comments.serv"

export const eleuthiaComments = new Elysia({ prefix: "/eleuthia/comments" })
  .use(session())

  // --- 1. GET /eleuthia/comments/user/:userId (Get comments on user profile - 10 per page default) ---
  .get(
    "/user/:userId",
    {
      params: EleuthiaCommentsModel.userParam,
      query: EleuthiaCommentsModel.listCommentsQuery,
      detail: {
        summary:
          "Get comments on user profile strictly by user ID (10 per page default)",
        tags: ["Eleuthia Comments"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaCommentsModel.listCommentsResponse,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaCommentsModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaCommentsModel.validationError,
      },
    },
    async ({ params, query }) => {
      return await EleuthiaCommentsServ.getProfileComments(params.userId, query)
    }
  )

  // --- 2. POST /eleuthia/comments/user/:userId (Post comment on user profile) ---
  .post(
    "/user/:userId",
    {
      params: EleuthiaCommentsModel.userParam,
      body: EleuthiaCommentsModel.createCommentBody,
      detail: {
        summary: "Post comment on user profile strictly by target user ID",
        tags: ["Eleuthia Comments"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaCommentsModel.createCommentResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaCommentsModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaCommentsModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaCommentsModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaCommentsModel.validationError,
      },
    },
    async ({ params, body, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaCommentsServ.createProfileComment(
        user.id,
        params.userId,
        body
      )
    }
  )

  // --- 3. GET /eleuthia/comments/lists/:userId/:mediaType (Get comments on user list - 10 per page default) ---
  .get(
    "/lists/:userId/:mediaType",
    {
      params: EleuthiaCommentsModel.listUserParam,
      query: EleuthiaCommentsModel.listCommentsQuery,
      detail: {
        summary:
          "Get comments on user media list strictly by user ID and media domain (10 per page default)",
        tags: ["Eleuthia Comments"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaCommentsModel.listCommentsResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaCommentsModel.badRequestError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaCommentsModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaCommentsModel.validationError,
      },
    },
    async ({ params, query }) => {
      return await EleuthiaCommentsServ.getListComments(
        params.userId,
        params.mediaType,
        query
      )
    }
  )

  // --- 4. POST /eleuthia/comments/lists/:userId/:mediaType (Post comment on user list) ---
  .post(
    "/lists/:userId/:mediaType",
    {
      params: EleuthiaCommentsModel.listUserParam,
      body: EleuthiaCommentsModel.createCommentBody,
      detail: {
        summary:
          "Post comment on user media list strictly by target user ID and media domain",
        tags: ["Eleuthia Comments"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaCommentsModel.createCommentResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaCommentsModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaCommentsModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaCommentsModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaCommentsModel.validationError,
      },
    },
    async ({ params, body, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaCommentsServ.createListComment(
        user.id,
        params.userId,
        params.mediaType,
        body
      )
    }
  )

  // --- 5. DELETE /eleuthia/comments/:commentId/reply/:replyId (Delete reply to comment) ---
  .delete(
    "/:commentId/reply/:replyId",
    {
      params: EleuthiaCommentsModel.replyParam,
      detail: {
        summary: "Delete reply to comment strictly by reply ID",
        tags: ["Eleuthia Comments"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaCommentsModel.deleteReplyResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaCommentsModel.unauthorizedError,
        [HTTP_STATUS.FORBIDDEN]: EleuthiaCommentsModel.forbiddenError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaCommentsModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaCommentsModel.validationError,
      },
    },
    async ({ params, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaCommentsServ.deleteReply(
        user,
        params.commentId,
        params.replyId
      )
    }
  )

  // --- 5b. PATCH /eleuthia/comments/:commentId/reply/:replyId (Update reply to comment) ---
  .patch(
    "/:commentId/reply/:replyId",
    {
      params: EleuthiaCommentsModel.replyParam,
      body: EleuthiaCommentsModel.createReplyBody,
      detail: {
        summary: "Update reply to comment strictly by reply ID",
        tags: ["Eleuthia Comments"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaCommentsModel.createReplyResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaCommentsModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaCommentsModel.unauthorizedError,
        [HTTP_STATUS.FORBIDDEN]: EleuthiaCommentsModel.forbiddenError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaCommentsModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaCommentsModel.validationError,
      },
    },
    async ({ params, body, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaCommentsServ.updateReply(
        user,
        params.commentId,
        params.replyId,
        body
      )
    }
  )

  // --- 6. POST /eleuthia/comments/:commentId/reply (Reply to comment) ---
  .post(
    "/:commentId/reply",
    {
      params: EleuthiaCommentsModel.commentParam,
      body: EleuthiaCommentsModel.createReplyBody,
      detail: {
        summary: "Post owner reply to comment strictly by comment ID",
        tags: ["Eleuthia Comments"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaCommentsModel.createReplyResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaCommentsModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaCommentsModel.unauthorizedError,
        [HTTP_STATUS.FORBIDDEN]: EleuthiaCommentsModel.forbiddenError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaCommentsModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaCommentsModel.validationError,
      },
    },
    async ({ params, body, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaCommentsServ.createReply(
        user.id,
        params.commentId,
        body
      )
    }
  )

  // --- 7. DELETE /eleuthia/comments/:commentId (Delete comment) ---
  .delete(
    "/:commentId",
    {
      params: EleuthiaCommentsModel.commentParam,
      detail: {
        summary: "Delete comment strictly by comment ID (UUID)",
        tags: ["Eleuthia Comments"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaCommentsModel.deleteCommentResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaCommentsModel.unauthorizedError,
        [HTTP_STATUS.FORBIDDEN]: EleuthiaCommentsModel.forbiddenError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaCommentsModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaCommentsModel.validationError,
      },
    },
    async ({ params, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaCommentsServ.deleteComment(user, params.commentId)
    }
  )

export default eleuthiaComments
