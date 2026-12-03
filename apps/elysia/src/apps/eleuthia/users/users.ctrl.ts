import { HTTP_STATUS } from "../../../constants"
import { Elysia } from "elysia"
import { session } from "../../../core/plugins/session"
import { EleuthiaUsersModel } from "./users.model"
import { EleuthiaFriendsModel } from "../friends/friends.model"
import { EleuthiaUsersServ } from "./users.serv"

export const eleuthiaUsers = new Elysia({ prefix: "/eleuthia/users" })
  .use(session())

  // --- 1. GET /eleuthia/users (Search / list users) ---
  .get(
    "/",
    {
      query: EleuthiaUsersModel.listUsersQuery,
      detail: {
        summary: "Search and list public users (10 per page default)",
        tags: ["Eleuthia Users"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaUsersModel.listUsersResponse,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaUsersModel.validationError,
      },
    },
    async ({ query }) => {
      return await EleuthiaUsersServ.listUsers(query)
    }
  )

  // --- 2. GET /eleuthia/users/me (Return full account info) ---
  .get(
    "/me",
    {
      detail: {
        summary: "Return full account information for authenticated user",
        tags: ["Eleuthia Users"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaUsersModel.currentUserResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaUsersModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaUsersModel.notFoundError,
      },
    },
    async ({ session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaUsersServ.getMe(user.id)
    }
  )

  // --- 3. PATCH /eleuthia/users/me (Update account info, assets, settings) ---
  .patch(
    "/me",
    {
      body: EleuthiaUsersModel.updateMeBody,
      detail: {
        summary:
          "Update account info, profile customization, settings, and assets for authenticated user",
        tags: ["Eleuthia Users"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaUsersModel.updateMeResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaUsersModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaUsersModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaUsersModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaUsersModel.validationError,
      },
    },
    async ({ body, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaUsersServ.updateMe(user.id, body)
    }
  )

  // --- 3a. POST /eleuthia/users/me/assets (Upload asset to S3) ---
  .post(
    "/me/assets",
    {
      body: EleuthiaUsersModel.uploadAssetBody,
      detail: {
        summary:
          "Upload user profile asset (avatar, banner, frame, nameplate) to storage",
        tags: ["Eleuthia Users"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaUsersModel.uploadAssetResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaUsersModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaUsersModel.unauthorizedError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaUsersModel.validationError,
      },
    },
    async ({ body, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaUsersServ.uploadAsset(user.id, body)
    }
  )

  // --- 3b. DELETE /eleuthia/users/me/assets (Delete asset from S3) ---
  .delete(
    "/me/assets",
    {
      body: EleuthiaUsersModel.deleteAssetBody,
      detail: {
        summary: "Delete user profile asset from storage",
        tags: ["Eleuthia Users"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaUsersModel.deleteAssetResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaUsersModel.unauthorizedError,
        [HTTP_STATUS.FORBIDDEN]: EleuthiaUsersModel.forbiddenError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaUsersModel.validationError,
      },
    },
    async ({ body, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaUsersServ.deleteAsset(user.id, body.key)
    }
  )

  // --- 4. DELETE /eleuthia/users/activity/:id (Delete activity item) ---
  .delete(
    "/activity/:id",
    {
      params: EleuthiaUsersModel.activityItemParam,
      detail: {
        summary: "Delete user activity log item by activity ID",
        tags: ["Eleuthia Users"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaUsersModel.deleteActivityResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaUsersModel.unauthorizedError,
        [HTTP_STATUS.FORBIDDEN]: EleuthiaUsersModel.forbiddenError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaUsersModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaUsersModel.validationError,
      },
    },
    async ({ params, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaUsersServ.deleteActivity(
        user.id,
        user.permissions,
        params.id
      )
    }
  )

  // --- 5. POST /eleuthia/users/:userId/block (Block user) ---
  .post(
    "/:userId/block",
    {
      params: EleuthiaUsersModel.userParam,
      detail: {
        summary: "Block a target user strictly by user ID",
        tags: ["Eleuthia Users"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaUsersModel.blockUserResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaUsersModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaUsersModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaUsersModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaUsersModel.validationError,
      },
    },
    async ({ params, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaUsersServ.blockUser(user.id, params.userId)
    }
  )

  // --- 6. POST /eleuthia/users/:userId/unblock (Unblock user) ---
  .post(
    "/:userId/unblock",
    {
      params: EleuthiaUsersModel.userParam,
      detail: {
        summary: "Unblock a target user strictly by user ID",
        tags: ["Eleuthia Users"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaUsersModel.unblockUserResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaUsersModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaUsersModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaUsersModel.validationError,
      },
    },
    async ({ params, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaUsersServ.unblockUser(user.id, params.userId)
    }
  )

  // --- 7. GET /eleuthia/users/:userId/friendship (Get friendship status with target user) ---
  .get(
    "/:userId/friendship",
    {
      params: EleuthiaUsersModel.userParam,
      detail: {
        summary:
          "Get friendship & social relationship status with target user by user ID",
        tags: ["Eleuthia Users"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaUsersModel.friendshipResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaUsersModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaUsersModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaUsersModel.validationError,
      },
    },
    async ({ params, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaUsersServ.getFriendshipStatus(user.id, params.userId)
    }
  )

  // --- 8. GET /eleuthia/users/:userId/assets (Get user assets: avatar, banner, decor) ---
  .get(
    "/:userId/assets",
    {
      params: EleuthiaUsersModel.userParam,
      detail: {
        summary:
          "Get public user assets (avatar, banner, decor) strictly by user ID",
        tags: ["Eleuthia Users"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaUsersModel.userAssetsResponse,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaUsersModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaUsersModel.validationError,
      },
    },
    async ({ params }) => {
      return await EleuthiaUsersServ.getUserAssets(params.userId)
    }
  )

  // --- 9. GET /eleuthia/users/:userId/badges (Get user badges) ---
  .get(
    "/:userId/badges",
    {
      params: EleuthiaUsersModel.userParam,
      detail: {
        summary:
          "Get user unlocked badges mapped with full metadata strictly by user ID",
        tags: ["Eleuthia Users"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaUsersModel.userBadgesResponse,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaUsersModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaUsersModel.validationError,
      },
    },
    async ({ params }) => {
      return await EleuthiaUsersServ.getUserBadges(params.userId)
    }
  )

  // --- 10. POST /eleuthia/users/:userId/badges/evaluate (Evaluate badge eligibility) ---
  .post(
    "/:userId/badges/evaluate",
    {
      params: EleuthiaUsersModel.userParam,
      detail: {
        summary:
          "Evaluate and award eligible badge achievements for user by user ID",
        tags: ["Eleuthia Users"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaUsersModel.evaluateBadgesResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaUsersModel.unauthorizedError,
        [HTTP_STATUS.FORBIDDEN]: EleuthiaUsersModel.forbiddenError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaUsersModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaUsersModel.validationError,
      },
    },
    async ({ params, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaUsersServ.evaluateBadges(
        { id: user.id, permissions: user.permissions },
        params.userId
      )
    }
  )

  // --- 11. GET /eleuthia/users/:userId/activity/:category (Get user activity feed filtered by category) ---
  .get(
    "/:userId/activity/:category",
    {
      params: EleuthiaUsersModel.activityCategoryParam,
      query: EleuthiaUsersModel.activityPaginationQuery,
      detail: {
        summary:
          "Get user activity feed filtered by category strictly by user ID",
        tags: ["Eleuthia Users"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaUsersModel.activityResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaUsersModel.badRequestError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaUsersModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaUsersModel.validationError,
      },
    },
    async ({ params, query, session: userSession }) => {
      return await EleuthiaUsersServ.getUserActivityByCategory(
        params.userId,
        params.category,
        query,
        userSession.getUser()
      )
    }
  )

  // --- 12. GET /eleuthia/users/:userId/activity (Get user full activity feed) ---
  .get(
    "/:userId/activity",
    {
      params: EleuthiaUsersModel.userParam,
      query: EleuthiaUsersModel.activityPaginationQuery,
      detail: {
        summary:
          "Get user full activity stream (10 per page default) strictly by user ID",
        tags: ["Eleuthia Users"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaUsersModel.activityResponse,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaUsersModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaUsersModel.validationError,
      },
    },
    async ({ params, query, session: userSession }) => {
      return await EleuthiaUsersServ.getUserActivity(
        params.userId,
        query,
        userSession.getUser()
      )
    }
  )

  // --- 13. GET /eleuthia/users/:userId/favorites/all (Get all user favorites across all categories at once) ---
  .get(
    "/:userId/favorites/all",
    {
      params: EleuthiaUsersModel.userParam,
      query: EleuthiaUsersModel.allFavoritesQuery,
      detail: {
        summary:
          "Get all user favorites in all categories at once strictly by user ID",
        tags: ["Eleuthia Users"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaUsersModel.allFavoritesResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaUsersModel.badRequestError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaUsersModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaUsersModel.validationError,
      },
    },
    async ({ params, query }) => {
      return await EleuthiaUsersServ.getAllUserFavorites(params.userId, query)
    }
  )

  // --- 14. GET /eleuthia/users/:userId/favorites/:category (Get user favorites filtered by category) ---
  .get(
    "/:userId/favorites/:category",
    {
      params: EleuthiaUsersModel.favoritesCategoryParam,
      query: EleuthiaUsersModel.activityPaginationQuery,
      detail: {
        summary: "Get user favorites filtered by category strictly by user ID",
        tags: ["Eleuthia Users"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaUsersModel.favoritesResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaUsersModel.badRequestError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaUsersModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaUsersModel.validationError,
      },
    },
    async ({ params, query }) => {
      return await EleuthiaUsersServ.getUserFavoritesByCategory(
        params.userId,
        params.category,
        query
      )
    }
  )

  // --- 15. GET /eleuthia/users/:userId/favorites (Get user favorites) ---
  .get(
    "/:userId/favorites",
    {
      params: EleuthiaUsersModel.userParam,
      query: EleuthiaUsersModel.activityPaginationQuery,
      detail: {
        summary: "Get user favorites (10 per page default) strictly by user ID",
        tags: ["Eleuthia Users"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaUsersModel.favoritesResponse,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaUsersModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaUsersModel.validationError,
      },
    },
    async ({ params, query }) => {
      return await EleuthiaUsersServ.getUserFavorites(params.userId, query)
    }
  )

  // --- 15. GET /eleuthia/users/:userId (Get user public profile info) ---
  .get(
    "/:userId",
    {
      params: EleuthiaUsersModel.userParam,
      detail: {
        summary: "Get public user profile information strictly by user ID",
        tags: ["Eleuthia Users"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaUsersModel.userProfileResponse,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaUsersModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaUsersModel.validationError,
      },
    },
    async ({ params, session: userSession }) => {
      return await EleuthiaUsersServ.getUserProfile(
        params.userId,
        userSession.user?.id
      )
    }
  )

  // --- 16. GET /eleuthia/users/:userId/friends (Get user public friends) ---
  .get(
    "/:userId/friends",
    {
      params: EleuthiaUsersModel.userParam,
      query: EleuthiaFriendsModel.listFriendsQuery,
      detail: {
        summary: "Get public friends list of target user strictly by user ID",
        tags: ["Eleuthia Users"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaFriendsModel.listFriendsResponse,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaUsersModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaUsersModel.validationError,
      },
    },
    async ({ params, query, session: userSession }) => {
      return await EleuthiaUsersServ.getUserFriends(
        params.userId,
        query,
        userSession.user?.id
      )
    }
  )

export default eleuthiaUsers
