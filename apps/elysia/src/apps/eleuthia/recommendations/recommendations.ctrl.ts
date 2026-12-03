import { HTTP_STATUS } from "../../../constants"
import { Elysia } from "elysia"
import { session } from "../../../core/plugins/session"
import { EleuthiaRecommendationsModel } from "./recommendations.model"
import { EleuthiaRecommendationsServ } from "./recommendations.serv"

export const eleuthiaRecommendations = new Elysia({
  prefix: "/eleuthia/recommendations",
})
  .use(session())

  // --- 1. POST /eleuthia/recommendations (Submit media recommendation) ---
  .post(
    "/",
    {
      body: EleuthiaRecommendationsModel.submitBody,
      detail: {
        summary: "Submit media recommendation strictly by media IDs",
        tags: ["Eleuthia Recommendations"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaRecommendationsModel.submitResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaRecommendationsModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]:
          EleuthiaRecommendationsModel.unauthorizedError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaRecommendationsModel.validationError,
      },
    },
    async ({ body, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaRecommendationsServ.submitRecommendation(
        user.id,
        body
      )
    }
  )

  // --- 2. GET /eleuthia/recommendations/:type/:id (Get recommendations for media - 10 per page default) ---
  .get(
    "/:type/:id",
    {
      params: EleuthiaRecommendationsModel.mediaParam,
      query: EleuthiaRecommendationsModel.listRecommendationsQuery,
      detail: {
        summary:
          "Get recommendations for media strictly by media domain and ID (10 per page default)",
        tags: ["Eleuthia Recommendations"],
      },
      response: {
        [HTTP_STATUS.OK]:
          EleuthiaRecommendationsModel.listRecommendationsResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaRecommendationsModel.badRequestError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaRecommendationsModel.validationError,
      },
    },
    async ({ params, query, session: userSession }) => {
      const currentUser = userSession.getUser()
      return await EleuthiaRecommendationsServ.getMediaRecommendations(
        params.type,
        params.id,
        query,
        currentUser?.id
      )
    }
  )

  // --- 3. DELETE /eleuthia/recommendations/:id (Delete recommendation) ---
  .delete(
    "/:id",
    {
      params: EleuthiaRecommendationsModel.recommendationParam,
      detail: {
        summary:
          "Delete recommendation strictly by numerical recommendation ID",
        tags: ["Eleuthia Recommendations"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaRecommendationsModel.deleteResponse,
        [HTTP_STATUS.UNAUTHORIZED]:
          EleuthiaRecommendationsModel.unauthorizedError,
        [HTTP_STATUS.FORBIDDEN]: EleuthiaRecommendationsModel.forbiddenError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaRecommendationsModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaRecommendationsModel.validationError,
      },
    },
    async ({ params, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaRecommendationsServ.deleteRecommendation(
        user,
        params.id
      )
    }
  )

  // --- 4. POST /eleuthia/recommendations/:id/vote (Vote on recommendation) ---
  .post(
    "/:id/vote",
    {
      params: EleuthiaRecommendationsModel.recommendationParam,
      body: EleuthiaRecommendationsModel.voteBody,
      detail: {
        summary: "Vote on recommendation strictly by recommendation ID",
        tags: ["Eleuthia Recommendations"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaRecommendationsModel.voteResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaRecommendationsModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]:
          EleuthiaRecommendationsModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaRecommendationsModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaRecommendationsModel.validationError,
      },
    },
    async ({ params, body, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaRecommendationsServ.voteRecommendation(
        user.id,
        params.id,
        body.voteType
      )
    }
  )

export default eleuthiaRecommendations
