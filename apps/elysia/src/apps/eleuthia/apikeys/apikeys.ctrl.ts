import { HTTP_STATUS } from "../../../constants"
import { Elysia } from "elysia"
import { session } from "../../../core/plugins/session"
import { EleuthiaApiKeysModel } from "./apikeys.model"
import { EleuthiaApiKeysServ } from "./apikeys.serv"

export const eleuthiaApiKeys = new Elysia({ prefix: "/eleuthia/auth/apikeys" })
  .use(session())

  // GET /eleuthia/auth/apikeys
  .get(
    "",
    {
      query: EleuthiaApiKeysModel.listQuery,
      detail: {
        summary: "Get all API keys (10 per page)",
        tags: ["Eleuthia API Keys"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaApiKeysModel.listResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaApiKeysModel.unauthorizedError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaApiKeysModel.validationError,
      },
    },
    async ({ query, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaApiKeysServ.listKeys(user.id, query)
    }
  )

  // POST /eleuthia/auth/apikeys
  .post(
    "",
    {
      body: EleuthiaApiKeysModel.createBody,
      detail: {
        summary: "Create API key",
        tags: ["Eleuthia API Keys"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaApiKeysModel.createResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaApiKeysModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaApiKeysModel.unauthorizedError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaApiKeysModel.validationError,
      },
    },
    async ({ body, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaApiKeysServ.createKey(user.id, body)
    }
  )

  // PATCH /eleuthia/auth/apikeys/:keyId
  .patch(
    "/:keyId",
    {
      params: EleuthiaApiKeysModel.keyParams,
      body: EleuthiaApiKeysModel.updateBody,
      detail: {
        summary: "Update API key",
        tags: ["Eleuthia API Keys"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaApiKeysModel.updateResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaApiKeysModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaApiKeysModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaApiKeysModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaApiKeysModel.validationError,
      },
    },
    async ({ params: { keyId }, body, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaApiKeysServ.updateKey(user.id, keyId, body)
    }
  )

  // DELETE /eleuthia/auth/apikeys/:keyId
  .delete(
    "/:keyId",
    {
      params: EleuthiaApiKeysModel.keyParams,
      detail: {
        summary: "Delete API key",
        tags: ["Eleuthia API Keys"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaApiKeysModel.deleteResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaApiKeysModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaApiKeysModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaApiKeysModel.validationError,
      },
    },
    async ({ params: { keyId }, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaApiKeysServ.deleteKey(user.id, keyId)
    }
  )

  // POST /eleuthia/auth/apikeys/:keyId/regenerate
  .post(
    "/:keyId/regenerate",
    {
      params: EleuthiaApiKeysModel.keyParams,
      detail: {
        summary: "Regenerate API key",
        tags: ["Eleuthia API Keys"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaApiKeysModel.regenerateResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaApiKeysModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaApiKeysModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaApiKeysModel.validationError,
      },
    },
    async ({ params: { keyId }, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaApiKeysServ.regenerateKey(user.id, keyId)
    }
  )

export default eleuthiaApiKeys
