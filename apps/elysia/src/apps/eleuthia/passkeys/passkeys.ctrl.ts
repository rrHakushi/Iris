import { TIME, HTTP_STATUS } from "../../../constants"
import { Elysia } from "elysia"
import { session } from "../../../core/plugins/session"
import { EleuthiaPasskeysModel } from "./passkeys.model"
import { EleuthiaPasskeysServ } from "./passkeys.serv"
import { getDomainConfig } from "../../../core/utils/domain"

export const eleuthiaPasskeys = new Elysia({
  prefix: "/eleuthia/auth/twofactor/passkeys",
})
  .use(session())

  // GET /eleuthia/auth/twofactor/passkeys
  .get(
    "",
    {
      query: EleuthiaPasskeysModel.listQuery,
      detail: {
        summary: "Get all passkeys (10 per page)",
        tags: ["Eleuthia Passkeys"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaPasskeysModel.listResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaPasskeysModel.unauthorizedError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaPasskeysModel.validationError,
      },
    },
    async ({ query, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaPasskeysServ.listPasskeys(user.id, query)
    }
  )

  // POST /eleuthia/auth/twofactor/passkeys (challenge)
  .post(
    "",
    {
      detail: {
        summary: "Create new passkey registration challenge",
        tags: ["Eleuthia Passkeys"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaPasskeysModel.createChallengeResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaPasskeysModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaPasskeysModel.notFoundError,
      },
    },
    async ({ request, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaPasskeysServ.createRegistrationChallenge(
        user.id,
        request
      )
    }
  )

  // POST /eleuthia/auth/twofactor/passkeys/login (challenge)
  .post(
    "/login",
    {
      body: EleuthiaPasskeysModel.loginBody,
      detail: {
        summary: "Generate passkey authentication/login challenge",
        tags: ["Eleuthia Passkeys"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaPasskeysModel.loginResponse,
      },
    },
    async ({ body, request }) => {
      return await EleuthiaPasskeysServ.createLoginChallenge(
        body ?? undefined,
        request
      )
    }
  )

  // POST /eleuthia/auth/twofactor/passkeys/login/verify
  .post(
    "/login/verify",
    {
      body: EleuthiaPasskeysModel.verifyLoginBody,
      detail: {
        summary:
          "Verify passkey authentication assertion for passwordless login",
        tags: ["Eleuthia Passkeys"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaPasskeysModel.verifyLoginResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaPasskeysModel.badRequestError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaPasskeysModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaPasskeysModel.validationError,
      },
    },
    async ({ body, request, cookie: { session: sessionCookie } }) => {
      const res = await EleuthiaPasskeysServ.verifyLogin(body, request)
      if (res.token && sessionCookie) {
        const { isSecure, cookieDomain } = getDomainConfig()
        sessionCookie.set({
          value: res.token,
          httpOnly: true,
          sameSite: "lax",
          path: "/",
          secure: isSecure,
          maxAge: TIME.DAYS_PER_YEAR * TIME.SECONDS_PER_DAY,
          ...(cookieDomain ? { domain: cookieDomain } : {}),
        })
      }
      return res
    }
  )

  // POST /eleuthia/auth/twofactor/passkeys/verify
  .post(
    "/verify",
    {
      body: EleuthiaPasskeysModel.verifyBody,
      detail: {
        summary: "Verify passkey registration",
        tags: ["Eleuthia Passkeys"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaPasskeysModel.verifyResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaPasskeysModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaPasskeysModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaPasskeysModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaPasskeysModel.validationError,
      },
    },
    async ({ body, request, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaPasskeysServ.verifyRegistration(
        user.id,
        body,
        request
      )
    }
  )

  // DELETE /eleuthia/auth/twofactor/passkeys/:passkeyId
  .delete(
    "/:passkeyId",
    {
      params: EleuthiaPasskeysModel.passkeyParams,
      detail: {
        summary: "Delete passkey",
        tags: ["Eleuthia Passkeys"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaPasskeysModel.deleteResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaPasskeysModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaPasskeysModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaPasskeysModel.validationError,
      },
    },
    async ({ params: { passkeyId }, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaPasskeysServ.deletePasskey(user.id, passkeyId)
    }
  )

export default eleuthiaPasskeys
