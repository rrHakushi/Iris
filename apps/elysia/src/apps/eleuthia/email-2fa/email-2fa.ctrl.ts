import { Elysia } from "elysia"
import { session } from "../../../core/plugins/session"
import { EleuthiaEmail2faModel } from "./email-2fa.model"
import { EleuthiaEmail2faServ } from "./email-2fa.serv"
import { getDomainConfig } from "../../../core/utils/domain"

export const eleuthiaEmail2fa = new Elysia({
  prefix: "/eleuthia/auth/twofactor/email",
})
  .use(session())

  // POST /eleuthia/auth/twofactor/email/setup
  .post(
    "/setup",
    {
      detail: {
        summary: "Setup 2FA email",
        description:
          "Initiates two-factor email verification by sending a 6-digit confirmation code to the user registered email address.",
        tags: ["Eleuthia Two-Factor Email"],
      },
      response: {
        200: EleuthiaEmail2faModel.setupResponse,
        400: EleuthiaEmail2faModel.badRequestError,
        401: EleuthiaEmail2faModel.unauthorizedError,
        404: EleuthiaEmail2faModel.notFoundError,
        429: EleuthiaEmail2faModel.tooManyRequestsError,
      },
    },
    async ({ session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaEmail2faServ.setupEmail2fa(user.id)
    }
  )

  // POST /eleuthia/auth/twofactor/email/send
  .post(
    "/send",
    {
      body: EleuthiaEmail2faModel.sendBody,
      detail: {
        summary: "Send 2FA verification email",
        description:
          "Dispatches a 2FA verification email for either an active login challenge (via mfaTicket) or an authenticated setup resend.",
        tags: ["Eleuthia Two-Factor Email"],
      },
      response: {
        200: EleuthiaEmail2faModel.sendResponse,
        400: EleuthiaEmail2faModel.badRequestError,
        401: EleuthiaEmail2faModel.unauthorizedError,
        404: EleuthiaEmail2faModel.notFoundError,
        422: EleuthiaEmail2faModel.validationError,
        429: EleuthiaEmail2faModel.tooManyRequestsError,
      },
    },
    async ({ body, session: userSession }) => {
      const user = userSession.getUser()
      return await EleuthiaEmail2faServ.sendEmail2fa(user?.id, body)
    }
  )

  // POST /eleuthia/auth/twofactor/email/verify
  .post(
    "/verify",
    {
      body: EleuthiaEmail2faModel.verifyBody,
      detail: {
        summary: "Verify 2FA email code",
        description:
          "Verifies a 6-digit email verification code to either complete Email 2FA setup or authenticate a login session.",
        tags: ["Eleuthia Two-Factor Email"],
      },
      response: {
        200: EleuthiaEmail2faModel.verifyResponse,
        400: EleuthiaEmail2faModel.badRequestError,
        401: EleuthiaEmail2faModel.unauthorizedError,
        404: EleuthiaEmail2faModel.notFoundError,
        422: EleuthiaEmail2faModel.validationError,
      },
    },
    async ({
      body,
      session: userSession,
      cookie: { session: sessionCookie },
    }) => {
      const user = userSession.getUser()
      const res = await EleuthiaEmail2faServ.verifyEmail2fa(user?.id, body)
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

  // DELETE /eleuthia/auth/twofactor/email
  .delete(
    "",
    {
      body: EleuthiaEmail2faModel.deleteBody,
      detail: {
        summary: "Remove 2FA email",
        description:
          "Disables Email two-factor authentication on the authenticated account.",
        tags: ["Eleuthia Two-Factor Email"],
      },
      response: {
        200: EleuthiaEmail2faModel.deleteResponse,
        400: EleuthiaEmail2faModel.badRequestError,
        401: EleuthiaEmail2faModel.unauthorizedError,
        404: EleuthiaEmail2faModel.notFoundError,
        422: EleuthiaEmail2faModel.validationError,
      },
    },
    async ({ body, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaEmail2faServ.deleteEmail2fa(user.id, body)
    }
  )

export default eleuthiaEmail2fa
