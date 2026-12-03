import { HTTP_STATUS } from "../../../constants"
import { Elysia } from "elysia"
import { session } from "../../../core/plugins/session"
import { EleuthiaActivityModel } from "./activity.model"
import { ActivityServ } from "./activity.serv"

export const eleuthiaActivity = new Elysia({ prefix: "/eleuthia/activity" })
  .use(session())

  // --- 1. POST /eleuthia/activity (Create a user status post) ---
  .post(
    "",
    {
      body: EleuthiaActivityModel.createStatusPostBody,
      detail: {
        summary: "Create a status post on your Eleuthia activity feed",
        tags: ["Eleuthia Activity"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaActivityModel.createStatusPostResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaActivityModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaActivityModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaActivityModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaActivityModel.validationError,
      },
    },
    async ({ body, session: userSession }) => {
      const user = userSession.requireUser()
      return await ActivityServ.createStatusPost(user.id, body)
    }
  )

  // --- 2. POST /eleuthia/activity/:id/like (Toggle like on an activity entry) ---
  .post(
    "/:id/like",
    {
      params: EleuthiaActivityModel.activityParam,
      detail: {
        summary: "Toggle like on an activity entry",
        tags: ["Eleuthia Activity"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaActivityModel.toggleLikeResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaActivityModel.unauthorizedError,
        [HTTP_STATUS.FORBIDDEN]: EleuthiaActivityModel.forbiddenError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaActivityModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaActivityModel.validationError,
      },
    },
    async ({ params, session: userSession }) => {
      const user = userSession.requireUser()
      return await ActivityServ.toggleLike(user.id, user.permissions, params.id)
    }
  )

  // --- 3. GET /eleuthia/activity/:id/replies (List replies for an activity entry) ---
  .get(
    "/:id/replies",
    {
      params: EleuthiaActivityModel.activityParam,
      query: EleuthiaActivityModel.repliesQuery,
      detail: {
        summary: "List replies for an activity entry",
        tags: ["Eleuthia Activity"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaActivityModel.repliesResponse,
        [HTTP_STATUS.FORBIDDEN]: EleuthiaActivityModel.forbiddenError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaActivityModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaActivityModel.validationError,
      },
    },
    async ({ params, query, session: userSession }) => {
      return await ActivityServ.getReplies(
        params.id,
        query,
        userSession.getUser()
      )
    }
  )

  // --- 4. POST /eleuthia/activity/:id/replies (Post reply on an activity entry) ---
  .post(
    "/:id/replies",
    {
      params: EleuthiaActivityModel.activityParam,
      body: EleuthiaActivityModel.createReplyBody,
      detail: {
        summary: "Add a reply to an activity entry",
        tags: ["Eleuthia Activity"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaActivityModel.createReplyResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaActivityModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaActivityModel.unauthorizedError,
        [HTTP_STATUS.FORBIDDEN]: EleuthiaActivityModel.forbiddenError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaActivityModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaActivityModel.validationError,
      },
    },
    async ({ params, body, session: userSession }) => {
      const user = userSession.requireUser()
      return await ActivityServ.createReply(
        user.id,
        user.permissions,
        params.id,
        body
      )
    }
  )

  // --- 5. DELETE /eleuthia/activity/:id/replies/:replyId (Delete reply) ---
  .delete(
    "/:id/replies/:replyId",
    {
      params: EleuthiaActivityModel.replyParam,
      detail: {
        summary: "Delete an activity reply",
        tags: ["Eleuthia Activity"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaActivityModel.deleteReplyResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaActivityModel.unauthorizedError,
        [HTTP_STATUS.FORBIDDEN]: EleuthiaActivityModel.forbiddenError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaActivityModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaActivityModel.validationError,
      },
    },
    async ({ params, session: userSession }) => {
      const user = userSession.requireUser()
      return await ActivityServ.deleteReply(
        user.id,
        user.permissions,
        params.id,
        params.replyId
      )
    }
  )

export default eleuthiaActivity
