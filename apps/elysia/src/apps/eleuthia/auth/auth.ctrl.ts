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
        200: EleuthiaAuthModel.loginResponse,
        401: EleuthiaAuthModel.unauthorizedError,
        422: EleuthiaAuthModel.validationError,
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
          maxAge: 365 * 24 * 60 * 60,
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
        200: EleuthiaAuthModel.logoutResponse,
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
        200: EleuthiaAuthModel.registerResponse,
        400: EleuthiaAuthModel.badRequestError,
        409: EleuthiaAuthModel.conflictError,
        422: EleuthiaAuthModel.validationError,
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
        200: EleuthiaAuthModel.changePasswordResponse,
        400: EleuthiaAuthModel.badRequestError,
        401: EleuthiaAuthModel.unauthorizedError,
        404: EleuthiaAuthModel.notFoundError,
        422: EleuthiaAuthModel.validationError,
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
        200: EleuthiaAuthModel.forgotPasswordResponse,
        422: EleuthiaAuthModel.validationError,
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
        200: EleuthiaAuthModel.resetPasswordResponse,
        400: EleuthiaAuthModel.badRequestError,
        422: EleuthiaAuthModel.validationError,
      },
    },
    async ({ body }) => {
      return await EleuthiaAuthServ.resetPassword(body)
    }
  )

export default eleuthiaAuth
