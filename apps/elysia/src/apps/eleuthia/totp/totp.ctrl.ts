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
        200: EleuthiaTotpModel.setupResponse,
        401: EleuthiaTotpModel.unauthorizedError,
        404: EleuthiaTotpModel.notFoundError,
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
        200: EleuthiaTotpModel.verifyResponse,
        400: EleuthiaTotpModel.badRequestError,
        401: EleuthiaTotpModel.unauthorizedError,
        404: EleuthiaTotpModel.notFoundError,
        422: EleuthiaTotpModel.validationError,
      },
    },
    async ({
      body,
      session: userSession,
      cookie: { session: sessionCookie },
    }) => {
      const res = await EleuthiaTotpServ.verifyTotp(userSession.user?.id, body)
      if (res.token && sessionCookie) {
        const { isSecure, cookieDomain } = getDomainConfig()
        sessionCookie.set({
          value: res.token,
          httpOnly: true,
          sameSite: "lax",
          path: "/",
          secure: isSecure,
          maxAge: 365 * 24 * 60 * 60,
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
        200: EleuthiaTotpModel.deleteResponse,
        400: EleuthiaTotpModel.badRequestError,
        401: EleuthiaTotpModel.unauthorizedError,
        404: EleuthiaTotpModel.notFoundError,
        422: EleuthiaTotpModel.validationError,
      },
    },
    async ({ body, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaTotpServ.deleteTotp(user.id, body)
    }
  )

export default eleuthiaTotp
