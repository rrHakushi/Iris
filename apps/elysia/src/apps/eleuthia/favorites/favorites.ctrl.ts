import { HTTP_STATUS } from "../../../constants"
import { Elysia } from "elysia"
import { session } from "../../../core/plugins/session"
import { EleuthiaFavoritesModel } from "./favorites.model"
import { EleuthiaUsersModel } from "../users/users.model"
import { EleuthiaFavoritesServ } from "./favorites.serv"
import { EleuthiaUsersServ } from "../users/users.serv"

export const eleuthiaFavorites = new Elysia({ prefix: "/eleuthia/favorites" })
  .use(session())

  // --- 0. GET /eleuthia/favorites/all (Get all favorites across all categories at once) ---
  .get(
    "/all",
    {
      query: EleuthiaUsersModel.allFavoritesQuery,
      detail: {
        summary: "Get all user favorites in all categories at once",
        tags: ["Eleuthia Favorites"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaUsersModel.allFavoritesResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaFavoritesModel.unauthorizedError,
      },
    },
    async ({ query, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaUsersServ.getAllUserFavorites(user.id, query)
    }
  )

  // --- 1. POST /eleuthia/favorites (Add media to user favorites) ---
  .post(
    "/",
    {
      body: EleuthiaFavoritesModel.addFavoriteBody,
      detail: {
        summary: "Add media or entity to user favorites strictly by IDs",
        tags: ["Eleuthia Favorites"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaFavoritesModel.addFavoriteResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaFavoritesModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaFavoritesModel.unauthorizedError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaFavoritesModel.validationError,
      },
    },
    async ({ body, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaFavoritesServ.addFavorite(user.id, body)
    }
  )

  // --- 2. GET /eleuthia/favorites/:category/:targetId (Check if target is in favorites) ---
  .get(
    "/:category/:targetId",
    {
      params: EleuthiaFavoritesModel.favoriteParam,
      detail: {
        summary:
          "Check if target is in user favorites strictly by category and target ID",
        tags: ["Eleuthia Favorites"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaFavoritesModel.checkFavoriteResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaFavoritesModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaFavoritesModel.unauthorizedError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaFavoritesModel.validationError,
      },
    },
    async ({ params, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaFavoritesServ.checkFavorite(
        user.id,
        params.category,
        params.targetId
      )
    }
  )

  // --- 3. DELETE /eleuthia/favorites/:category/:targetId (Remove target from favorites) ---
  .delete(
    "/:category/:targetId",
    {
      params: EleuthiaFavoritesModel.favoriteParam,
      detail: {
        summary:
          "Remove target from user favorites strictly by category and target ID",
        tags: ["Eleuthia Favorites"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaFavoritesModel.removeFavoriteResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaFavoritesModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaFavoritesModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaFavoritesModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaFavoritesModel.validationError,
      },
    },
    async ({ params, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaFavoritesServ.removeFavorite(
        user.id,
        params.category,
        params.targetId
      )
    }
  )

export default eleuthiaFavorites
