import { Elysia } from 'elysia'
import { session } from '../../../core/plugins/session'
import { EleuthiaActivityModel } from './activity.model'
import { ActivityServ } from './activity.serv'

export const eleuthiaActivity = new Elysia({ prefix: '/eleuthia/activity' })
  .use(session())

  // --- 1. POST /eleuthia/activity (Create a user status post) ---
  .post(
    '',
    {
      body: EleuthiaActivityModel.createStatusPostBody,
      detail: {
        summary: 'Create a status post on your Eleuthia activity feed',
        tags: ['Eleuthia Activity'],
      },
      response: {
        200: EleuthiaActivityModel.createStatusPostResponse,
        400: EleuthiaActivityModel.badRequestError,
        401: EleuthiaActivityModel.unauthorizedError,
        404: EleuthiaActivityModel.notFoundError,
        422: EleuthiaActivityModel.validationError,
      },
    },
    async ({ body, session: userSession }) => {
      const user = userSession.requireUser()
      return await ActivityServ.createStatusPost(user.id, body)
    }
  )

  // --- 2. POST /eleuthia/activity/:id/like (Toggle like on an activity entry) ---
  .post(
    '/:id/like',
    {
      params: EleuthiaActivityModel.activityParam,
      detail: {
        summary: 'Toggle like on an activity entry',
        tags: ['Eleuthia Activity'],
      },
      response: {
        200: EleuthiaActivityModel.toggleLikeResponse,
        401: EleuthiaActivityModel.unauthorizedError,
        403: EleuthiaActivityModel.forbiddenError,
        404: EleuthiaActivityModel.notFoundError,
        422: EleuthiaActivityModel.validationError,
      },
    },
    async ({ params, session: userSession }) => {
      const user = userSession.requireUser()
      return await ActivityServ.toggleLike(user.id, user.permissions, params.id)
    }
  )

  // --- 3. GET /eleuthia/activity/:id/replies (List replies for an activity entry) ---
  .get(
    '/:id/replies',
    {
      params: EleuthiaActivityModel.activityParam,
      query: EleuthiaActivityModel.repliesQuery,
      detail: {
        summary: 'List replies for an activity entry',
        tags: ['Eleuthia Activity'],
      },
      response: {
        200: EleuthiaActivityModel.repliesResponse,
        403: EleuthiaActivityModel.forbiddenError,
        404: EleuthiaActivityModel.notFoundError,
        422: EleuthiaActivityModel.validationError,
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
    '/:id/replies',
    {
      params: EleuthiaActivityModel.activityParam,
      body: EleuthiaActivityModel.createReplyBody,
      detail: {
        summary: 'Add a reply to an activity entry',
        tags: ['Eleuthia Activity'],
      },
      response: {
        200: EleuthiaActivityModel.createReplyResponse,
        400: EleuthiaActivityModel.badRequestError,
        401: EleuthiaActivityModel.unauthorizedError,
        403: EleuthiaActivityModel.forbiddenError,
        404: EleuthiaActivityModel.notFoundError,
        422: EleuthiaActivityModel.validationError,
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
    '/:id/replies/:replyId',
    {
      params: EleuthiaActivityModel.replyParam,
      detail: {
        summary: 'Delete an activity reply',
        tags: ['Eleuthia Activity'],
      },
      response: {
        200: EleuthiaActivityModel.deleteReplyResponse,
        401: EleuthiaActivityModel.unauthorizedError,
        403: EleuthiaActivityModel.forbiddenError,
        404: EleuthiaActivityModel.notFoundError,
        422: EleuthiaActivityModel.validationError,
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

