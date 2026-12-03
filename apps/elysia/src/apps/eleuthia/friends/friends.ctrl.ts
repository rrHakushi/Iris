import { HTTP_STATUS } from "../../../constants"
import { Elysia } from "elysia"
import { session } from "../../../core/plugins/session"
import { EleuthiaFriendsModel } from "./friends.model"
import { EleuthiaFriendsServ } from "./friends.serv"

export const eleuthiaFriends = new Elysia({ prefix: "/eleuthia/friends" })
  .use(session())

  // --- 1. GET /eleuthia/friends (Get friends list) ---
  .get(
    "/",
    {
      query: EleuthiaFriendsModel.listFriendsQuery,
      detail: {
        summary:
          "Get paginated friends list for authenticated user (10 per page default)",
        tags: ["Eleuthia Friends"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaFriendsModel.listFriendsResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaFriendsModel.unauthorizedError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaFriendsModel.validationError,
      },
    },
    async ({ query, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaFriendsServ.listFriends(user.id, query)
    }
  )

  // --- 2. GET /eleuthia/friends/requests (Get pending friend requests) ---
  .get(
    "/requests",
    {
      query: EleuthiaFriendsModel.listRequestsQuery,
      detail: {
        summary:
          "Get pending incoming or outgoing friend requests (10 per page default)",
        tags: ["Eleuthia Friends"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaFriendsModel.listRequestsResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaFriendsModel.unauthorizedError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaFriendsModel.validationError,
      },
    },
    async ({ query, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaFriendsServ.listFriendRequests(user.id, query)
    }
  )

  // --- 3. POST /eleuthia/friends/requests (Send friend request) ---
  .post(
    "/requests",
    {
      body: EleuthiaFriendsModel.sendRequestBody,
      detail: {
        summary: "Send friend request strictly by target user ID (UUID)",
        tags: ["Eleuthia Friends"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaFriendsModel.sendRequestResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaFriendsModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaFriendsModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaFriendsModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaFriendsModel.validationError,
      },
    },
    async ({ body, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaFriendsServ.sendFriendRequest(user.id, body)
    }
  )

  // --- 4. POST /eleuthia/friends/requests/:requestId/accept (Accept friend request) ---
  .post(
    "/requests/:requestId/accept",
    {
      params: EleuthiaFriendsModel.requestParam,
      detail: {
        summary: "Accept incoming friend request by request ID",
        tags: ["Eleuthia Friends"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaFriendsModel.acceptRequestResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaFriendsModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaFriendsModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaFriendsModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaFriendsModel.validationError,
      },
    },
    async ({ params, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaFriendsServ.acceptFriendRequest(
        user.id,
        params.requestId
      )
    }
  )

  // --- 5. POST /eleuthia/friends/requests/:requestId/decline (Decline friend request) ---
  .post(
    "/requests/:requestId/decline",
    {
      params: EleuthiaFriendsModel.requestParam,
      detail: {
        summary: "Decline incoming friend request by request ID",
        tags: ["Eleuthia Friends"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaFriendsModel.declineRequestResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaFriendsModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaFriendsModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaFriendsModel.validationError,
      },
    },
    async ({ params, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaFriendsServ.declineFriendRequest(
        user.id,
        params.requestId
      )
    }
  )

  // --- 6. GET /eleuthia/friends/media/:mediaType/:id (Get friends tracking status for media) ---
  .get(
    "/media/:mediaType/:id",
    {
      params: EleuthiaFriendsModel.mediaTrackingParam,
      detail: {
        summary:
          "Get friends tracking status and score for a specific media item",
        tags: ["Eleuthia Friends"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaFriendsModel.mediaTrackingResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaFriendsModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaFriendsModel.unauthorizedError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaFriendsModel.validationError,
      },
    },
    async ({ params, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaFriendsServ.getFriendsMediaTracking(
        user.id,
        params.mediaType,
        Number(params.id)
      )
    }
  )

  // --- 7. POST /eleuthia/friends/recommend (Recommend media directly to friend) ---
  .post(
    "/recommend",
    {
      body: EleuthiaFriendsModel.recommendBody,
      detail: {
        summary:
          "Recommend a media title directly to selected friends strictly by user IDs",
        tags: ["Eleuthia Friends"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaFriendsModel.recommendResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaFriendsModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaFriendsModel.unauthorizedError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaFriendsModel.validationError,
      },
    },
    async ({ body, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaFriendsServ.recommendToFriends(user.id, body)
    }
  )

  // --- 8. DELETE /eleuthia/friends/:friendId (Remove friend) ---
  .delete(
    "/:friendId",
    {
      params: EleuthiaFriendsModel.friendParam,
      detail: {
        summary:
          "Remove bilateral friendship strictly by friend user ID (UUID)",
        tags: ["Eleuthia Friends"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaFriendsModel.deleteFriendResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaFriendsModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaFriendsModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaFriendsModel.validationError,
      },
    },
    async ({ params, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaFriendsServ.removeFriend(user.id, params.friendId)
    }
  )

  // --- 9. PATCH /eleuthia/friends/:friendId (Update friendship settings) ---
  .patch(
    "/:friendId",
    {
      params: EleuthiaFriendsModel.friendParam,
      body: EleuthiaFriendsModel.updateFriendBody,
      detail: {
        summary: "Update friendship settings (privacy, nickname)",
        tags: ["Eleuthia Friends"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaFriendsModel.updateFriendResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaFriendsModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaFriendsModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaFriendsModel.validationError,
      },
    },
    async ({ params, body, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaFriendsServ.updateFriend(
        user.id,
        params.friendId,
        body
      )
    }
  )

  // --- 10. POST /eleuthia/friends/requests/:requestId/respond (Respond to friend request) ---
  .post(
    "/requests/:requestId/respond",
    {
      params: EleuthiaFriendsModel.requestParam,
      body: EleuthiaFriendsModel.respondRequestBody,
      detail: {
        summary: "Respond to friend request (ACCEPT, DECLINE, or BLOCK)",
        tags: ["Eleuthia Friends"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaFriendsModel.respondRequestResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaFriendsModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaFriendsModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaFriendsModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaFriendsModel.validationError,
      },
    },
    async ({ params, body, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaFriendsServ.respondFriendRequest(
        user.id,
        params.requestId,
        body.action
      )
    }
  )

  // --- 11. DELETE /eleuthia/friends/requests/:requestId (Cancel outgoing friend request) ---
  .delete(
    "/requests/:requestId",
    {
      params: EleuthiaFriendsModel.requestParam,
      detail: {
        summary: "Cancel outgoing pending friend request",
        tags: ["Eleuthia Friends"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaFriendsModel.cancelRequestResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaFriendsModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaFriendsModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaFriendsModel.validationError,
      },
    },
    async ({ params, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaFriendsServ.cancelFriendRequest(
        user.id,
        params.requestId
      )
    }
  )

  // --- 12. POST /eleuthia/friends/block (Block user) ---
  .post(
    "/block",
    {
      body: EleuthiaFriendsModel.blockUserBody,
      detail: {
        summary: "Block a user by target user ID or username",
        tags: ["Eleuthia Friends"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaFriendsModel.blockUserResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaFriendsModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaFriendsModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaFriendsModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaFriendsModel.validationError,
      },
    },
    async ({ body, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaFriendsServ.blockUser(user.id, body)
    }
  )

  // --- 13. DELETE /eleuthia/friends/block/:blockId (Unblock user) ---
  .delete(
    "/block/:blockId",
    {
      params: EleuthiaFriendsModel.blockParam,
      detail: {
        summary: "Unblock user by block ID or blocked user ID",
        tags: ["Eleuthia Friends"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaFriendsModel.unblockUserResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaFriendsModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaFriendsModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaFriendsModel.validationError,
      },
    },
    async ({ params, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaFriendsServ.unblockUser(user.id, params.blockId)
    }
  )

export default eleuthiaFriends
