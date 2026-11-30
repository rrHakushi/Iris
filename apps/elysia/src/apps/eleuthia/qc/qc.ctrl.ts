import { Elysia } from 'elysia'
import { session } from '../../../core/plugins/session'
import { EleuthiaQcModel } from './qc.model'
import { EleuthiaQcServ } from './qc.serv'
import { getDomainConfig } from '../../../core/utils/domain'

export const eleuthiaQc = new Elysia({ prefix: '/eleuthia/auth/qc' })
  .use(session())

  // POST /eleuthia/auth/qc/generate
  .post(
    '/generate',
    {
      body: EleuthiaQcModel.generateBody,
      detail: {
        summary: 'Generate quick connect session/code',
        tags: ['Eleuthia Quick Connect'],
      },
      response: {
        200: EleuthiaQcModel.generateResponse,
        422: EleuthiaQcModel.validationError,
      },
    },
    async ({ body }) => {
      return await EleuthiaQcServ.generateSession(body)
    }
  )

  // POST /eleuthia/auth/qc/approve
  .post(
    '/approve',
    {
      body: EleuthiaQcModel.approveBody,
      detail: {
        summary: 'Approve quick connect login',
        tags: ['Eleuthia Quick Connect'],
      },
      response: {
        200: EleuthiaQcModel.approveResponse,
        400: EleuthiaQcModel.badRequestError,
        401: EleuthiaQcModel.unauthorizedError,
        422: EleuthiaQcModel.validationError,
      },
    },
    async ({ body, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaQcServ.approveSession(user.id, body)
    }
  )

  // GET /eleuthia/auth/qc/status
  .get(
    '/status',
    {
      query: EleuthiaQcModel.statusQuery,
      detail: {
        summary: 'Get quick connect session status',
        tags: ['Eleuthia Quick Connect'],
      },
      response: {
        200: EleuthiaQcModel.statusResponse,
        422: EleuthiaQcModel.validationError,
      },
    },
    async ({ query, cookie: { session: sessionCookie } }) => {
      const res = await EleuthiaQcServ.checkStatus(query.sessionToken)
      if (res.status === 'approved' && res.token && sessionCookie) {
        const { isSecure, cookieDomain } = getDomainConfig()
        sessionCookie.set({
          value: res.token,
          httpOnly: true,
          sameSite: 'lax',
          path: '/',
          secure: isSecure,
          maxAge: 365 * 24 * 60 * 60,
          ...(cookieDomain ? { domain: cookieDomain } : {}),
        })
      }
      return res
    }
  )

export default eleuthiaQc
