import { Elysia } from 'elysia'
import { session } from '../../../core/plugins/session'
import { EleuthiaApiKeysModel } from './apikeys.model'
import { EleuthiaApiKeysServ } from './apikeys.serv'

export const eleuthiaApiKeys = new Elysia({ prefix: '/eleuthia/auth/apikeys' })
  .use(session())

  // GET /eleuthia/auth/apikeys
  .get(
    '',
    {
      query: EleuthiaApiKeysModel.listQuery,
      detail: {
        summary: 'Get all API keys (10 per page)',
        tags: ['Eleuthia API Keys'],
      },
      response: {
        200: EleuthiaApiKeysModel.listResponse,
        401: EleuthiaApiKeysModel.unauthorizedError,
        422: EleuthiaApiKeysModel.validationError,
      },
    },
    async ({ query, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaApiKeysServ.listKeys(user.id, query)
    }
  )

  // POST /eleuthia/auth/apikeys
  .post(
    '',
    {
      body: EleuthiaApiKeysModel.createBody,
      detail: {
        summary: 'Create API key',
        tags: ['Eleuthia API Keys'],
      },
      response: {
        200: EleuthiaApiKeysModel.createResponse,
        400: EleuthiaApiKeysModel.badRequestError,
        401: EleuthiaApiKeysModel.unauthorizedError,
        422: EleuthiaApiKeysModel.validationError,
      },
    },
    async ({ body, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaApiKeysServ.createKey(user.id, body)
    }
  )

  // PATCH /eleuthia/auth/apikeys/:keyId
  .patch(
    '/:keyId',
    {
      params: EleuthiaApiKeysModel.keyParams,
      body: EleuthiaApiKeysModel.updateBody,
      detail: {
        summary: 'Update API key',
        tags: ['Eleuthia API Keys'],
      },
      response: {
        200: EleuthiaApiKeysModel.updateResponse,
        400: EleuthiaApiKeysModel.badRequestError,
        401: EleuthiaApiKeysModel.unauthorizedError,
        404: EleuthiaApiKeysModel.notFoundError,
        422: EleuthiaApiKeysModel.validationError,
      },
    },
    async ({ params: { keyId }, body, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaApiKeysServ.updateKey(user.id, keyId, body)
    }
  )

  // DELETE /eleuthia/auth/apikeys/:keyId
  .delete(
    '/:keyId',
    {
      params: EleuthiaApiKeysModel.keyParams,
      detail: {
        summary: 'Delete API key',
        tags: ['Eleuthia API Keys'],
      },
      response: {
        200: EleuthiaApiKeysModel.deleteResponse,
        401: EleuthiaApiKeysModel.unauthorizedError,
        404: EleuthiaApiKeysModel.notFoundError,
        422: EleuthiaApiKeysModel.validationError,
      },
    },
    async ({ params: { keyId }, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaApiKeysServ.deleteKey(user.id, keyId)
    }
  )

  // POST /eleuthia/auth/apikeys/:keyId/regenerate
  .post(
    '/:keyId/regenerate',
    {
      params: EleuthiaApiKeysModel.keyParams,
      detail: {
        summary: 'Regenerate API key',
        tags: ['Eleuthia API Keys'],
      },
      response: {
        200: EleuthiaApiKeysModel.regenerateResponse,
        401: EleuthiaApiKeysModel.unauthorizedError,
        404: EleuthiaApiKeysModel.notFoundError,
        422: EleuthiaApiKeysModel.validationError,
      },
    },
    async ({ params: { keyId }, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaApiKeysServ.regenerateKey(user.id, keyId)
    }
  )

export default eleuthiaApiKeys
