import { TIME, HTTP_STATUS } from "../../../constants"
import { Elysia } from "elysia"
import { session } from "../../../core/plugins/session"
import { EleuthiaTotpModel } from "./totp.model"
import { EleuthiaTotpServ } from "./totp.serv"
import { getDomainConfig } from "../../../core/utils/domain"

export const eleuthiaTotp = new Elysia({
  prefix: "/eleuthia/auth/twofactor/totp",
})
  .use(session())

  // POST /eleuthia/auth/twofactor/totp/setup
  .post(
    "/setup",
    {
      detail: {
        summary: "Setup TOTP authenticator app",
        tags: ["Eleuthia Two-Factor TOTP"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaTotpModel.setupResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaTotpModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaTotpModel.notFoundError,
      },
    },
    async ({ session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaTotpServ.setupTotp(user.id)
    }
  )

  // POST /eleuthia/auth/twofactor/totp/verify
  .post(
    "/verify",
    {
      body: EleuthiaTotpModel.verifyBody,
      detail: {
        summary: "Verify TOTP token",
        tags: ["Eleuthia Two-Factor TOTP"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaTotpModel.verifyResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaTotpModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaTotpModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaTotpModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaTotpModel.validationError,
      },
    },
    async ({
      body,
      session: userSession,
      cookie: { session: sessionCookie },
    }) => {
      const res = await EleuthiaTotpServ.verifyTotp(userSession.user?.id, body)
      if ("token" in res && res.token && sessionCookie) {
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

  // DELETE /eleuthia/auth/twofactor/totp
  .delete(
    "",
    {
      body: EleuthiaTotpModel.deleteBody,
      detail: {
        summary: "Remove TOTP authenticator",
        tags: ["Eleuthia Two-Factor TOTP"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaTotpModel.deleteResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaTotpModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaTotpModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaTotpModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaTotpModel.validationError,
      },
    },
    async ({ body, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaTotpServ.deleteTotp(user.id, body)
    }
  )

export default eleuthiaTotp
