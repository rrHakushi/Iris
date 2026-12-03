import { TIME, HTTP_STATUS } from "../../../constants"
import { Elysia } from "elysia"
import { session } from "../../../core/plugins/session"
import { isAccountCreationAllowed } from "../../../core/plugins/controllers"
import { Forbidden } from "../../../core/errors/http-errors"
import { EleuthiaAuthModel } from "./auth.model"
import { EleuthiaAuthServ } from "./auth.serv"
import { getDomainConfig } from "../../../core/utils/domain"

export const eleuthiaAuth = new Elysia({ prefix: "/eleuthia/auth" })
  .use(session())

  // POST /eleuthia/auth/login
  .post(
    "/login",
    {
      body: EleuthiaAuthModel.loginBody,
      detail: {
        summary: "User login (JWT / session)",
        tags: ["Eleuthia Auth"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaAuthModel.loginResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaAuthModel.unauthorizedError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaAuthModel.validationError,
      },
    },
    async ({ body, cookie: { session: sessionCookie } }) => {
      const response = await EleuthiaAuthServ.login(body)

      // Set session cookie if authenticated
      if (response.token && sessionCookie) {
        const { isSecure, cookieDomain } = getDomainConfig()
        sessionCookie.set({
          value: response.token,
          httpOnly: true,
          sameSite: "lax",
          path: "/",
          secure: isSecure,
          maxAge: TIME.DAYS_PER_YEAR * TIME.SECONDS_PER_DAY,
          ...(cookieDomain ? { domain: cookieDomain } : {}),
        })
      }

      return response
    }
  )

  // POST /eleuthia/auth/logout
  .post(
    "/logout",
    {
      detail: {
        summary: "User logout (clears session cookie)",
        tags: ["Eleuthia Auth"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaAuthModel.logoutResponse,
      },
    },
    async ({ cookie: { session: sessionCookie } }) => {
      sessionCookie?.remove()
      return {
        success: true,
        message: "Logged out successfully",
      }
    }
  )

  // POST /eleuthia/auth/register
  .post(
    "/register",
    {
      body: EleuthiaAuthModel.registerBody,
      detail: {
        summary: "User registration",
        tags: ["Eleuthia Auth"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaAuthModel.registerResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaAuthModel.badRequestError,
        [HTTP_STATUS.CONFLICT]: EleuthiaAuthModel.conflictError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaAuthModel.validationError,
      },
    },
    async ({ body }) => {
      if (!isAccountCreationAllowed()) {
        throw new Forbidden("Account creation is disabled")
      }
      return await EleuthiaAuthServ.register(body)
    }
  )

  // POST /eleuthia/auth/password/change
  .post(
    "/password/change",
    {
      body: EleuthiaAuthModel.changePasswordBody,
      detail: {
        summary: "Change user password",
        tags: ["Eleuthia Auth"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaAuthModel.changePasswordResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaAuthModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaAuthModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaAuthModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaAuthModel.validationError,
      },
    },
    async ({ body, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaAuthServ.changePassword(user.id, body)
    }
  )

  // POST /eleuthia/auth/password/forgot
  .post(
    "/password/forgot",
    {
      body: EleuthiaAuthModel.forgotPasswordBody,
      detail: {
        summary: "Request password reset email",
        tags: ["Eleuthia Auth"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaAuthModel.forgotPasswordResponse,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaAuthModel.validationError,
      },
    },
    async ({ body }) => {
      return await EleuthiaAuthServ.forgotPassword(body)
    }
  )

  // POST /eleuthia/auth/password/reset
  .post(
    "/password/reset",
    {
      body: EleuthiaAuthModel.resetPasswordBody,
      detail: {
        summary: "Reset password with token",
        tags: ["Eleuthia Auth"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaAuthModel.resetPasswordResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaAuthModel.badRequestError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaAuthModel.validationError,
      },
    },
    async ({ body }) => {
      return await EleuthiaAuthServ.resetPassword(body)
    }
  )

export default eleuthiaAuth
