import { HTTP_STATUS } from "../../../constants"
import { Elysia } from "elysia"
import { session } from "../../../core/plugins/session"
import { SessionServ } from "../../../core/services/session.serv"
import { isAccountCreationAllowed } from "../../../core/utils/iris-config"
import { Forbidden, Unauthorized } from "../../../core/errors/http-errors"
import { clearSessionCookies, setSessionCookies } from "../../../core/utils/session-cookies"
import type { SessionCookieBag } from "../../../core/utils/session-cookies"
import { EleuthiaAuthModel } from "./auth.model"
import { EleuthiaAuthServ } from "./auth.serv"

export const eleuthiaAuth = new Elysia({ prefix: "/eleuthia/auth" })
  .use(session())

  // POST /eleuthia/auth/login
  .post(
    "/login",
    {
      body: EleuthiaAuthModel.loginBody,
      detail: {
        summary: "User login (opaque session + rotating refresh token)",
        tags: ["Eleuthia Auth"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaAuthModel.loginResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaAuthModel.unauthorizedError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaAuthModel.validationError,
      },
    },
    async ({ body, request, cookie }) => {
      const response = await EleuthiaAuthServ.login(body, request)

      if (response.token && response.refreshToken) {
        setSessionCookies(cookie as unknown as SessionCookieBag, {
          accessToken: response.token,
          refreshToken: response.refreshToken,
        })
      }

      return response
    }
  )

  // POST /eleuthia/auth/refresh
  .post(
    "/refresh",
    {
      body: EleuthiaAuthModel.refreshBody,
      detail: {
        summary: "Rotate access and refresh tokens",
        tags: ["Eleuthia Auth"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaAuthModel.refreshResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaAuthModel.unauthorizedError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaAuthModel.validationError,
      },
    },
    async ({ body, request, cookie }) => {
      const cookieBag = cookie as unknown as SessionCookieBag
      const rawRefreshToken = (typeof body?.refreshToken === "string" ? body.refreshToken.trim() : "") || (typeof cookieBag?.refresh_token?.value === "string" ? cookieBag.refresh_token.value.trim() : "")

      if (!rawRefreshToken) {
        clearSessionCookies(cookieBag)
        throw new Unauthorized("Missing refresh token.")
      }

      try {
        const issued = await SessionServ.refreshSession(rawRefreshToken, request)
        setSessionCookies(cookieBag, {
          accessToken: issued.accessToken,
          refreshToken: issued.refreshToken,
        })
        return {
          success: true,
          token: issued.accessToken,
          refreshToken: issued.refreshToken,
          accessExpiresAt: issued.accessExpiresAt,
          sessionId: issued.sessionId,
        }
      } catch (err) {
        if (err instanceof Unauthorized) {
          clearSessionCookies(cookieBag)
        }
        throw err
      }
    }
  )

  // GET /eleuthia/auth/session
  .get(
    "/session",
    {
      detail: {
        summary: "Verify current session / API key / OAuth token",
        tags: ["Eleuthia Auth"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaAuthModel.currentSessionResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaAuthModel.unauthorizedError,
      },
    },
    ({ session: userSession }) => {
      const user = userSession.requireUser()
      return {
        authenticated: true,
        sessionId: userSession.sessionId,
        authKind: userSession.authKind,
        user,
      }
    }
  )

  // POST /eleuthia/auth/logout
  .post(
    "/logout",
    {
      body: EleuthiaAuthModel.logoutBody,
      detail: {
        summary: "User logout (revokes session and clears cookies)",
        tags: ["Eleuthia Auth"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaAuthModel.logoutResponse,
      },
    },
    async ({ body, cookie, session: userSession }) => {
      const cookieBag = cookie as unknown as SessionCookieBag
      const accessToken = userSession.token || (typeof cookieBag?.session?.value === "string" ? cookieBag.session.value : null)
      const refreshToken = (typeof body?.refreshToken === "string" ? body.refreshToken : null) || (typeof cookieBag?.refresh_token?.value === "string" ? cookieBag.refresh_token.value : null)

      await SessionServ.revokeSessionByTokens(accessToken, refreshToken)
      clearSessionCookies(cookieBag)

      return {
        success: true,
        message: "Logged out successfully",
      }
    }
  )

  // GET /eleuthia/auth/sessions
  .get(
    "/sessions",
    {
      detail: {
        summary: "List active sessions for authenticated user",
        tags: ["Eleuthia Auth"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaAuthModel.listSessionsResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaAuthModel.unauthorizedError,
      },
    },
    async ({ session: userSession }) => {
      const user = userSession.requireUser()
      const sessions = await SessionServ.listUserSessions(user.id, userSession.sessionId)
      return {
        success: true,
        sessions,
      }
    }
  )

  // PATCH /eleuthia/auth/sessions/:sessionId
  .patch(
    "/sessions/:sessionId",
    {
      params: EleuthiaAuthModel.sessionParams,
      body: EleuthiaAuthModel.renameSessionBody,
      detail: {
        summary: "Rename a specific active session",
        tags: ["Eleuthia Auth"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaAuthModel.renameSessionResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaAuthModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaAuthModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaAuthModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaAuthModel.validationError,
      },
    },
    async ({ params, body, session: userSession }) => {
      const user = userSession.requireUser()
      const updated = await SessionServ.renameSession(user.id, params.sessionId, body.deviceName)
      return {
        success: true,
        message: "Session renamed",
        deviceName: updated.deviceName,
      }
    }
  )

  // DELETE /eleuthia/auth/sessions/:sessionId
  .delete(
    "/sessions/:sessionId",
    {
      params: EleuthiaAuthModel.sessionParams,
      detail: {
        summary: "Revoke a specific session",
        tags: ["Eleuthia Auth"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaAuthModel.revokeSessionResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaAuthModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaAuthModel.notFoundError,
      },
    },
    async ({ params: { sessionId }, cookie, session: userSession }) => {
      const user = userSession.requireUser()
      await SessionServ.revokeSessionById(user.id, sessionId)
      if (userSession.sessionId === sessionId) {
        clearSessionCookies(cookie as unknown as SessionCookieBag)
      }
      return {
        success: true,
        message: "Session revoked successfully",
      }
    }
  )

  // DELETE /eleuthia/auth/sessions
  .delete(
    "/sessions",
    {
      query: EleuthiaAuthModel.revokeSessionsQuery,
      detail: {
        summary: "Revoke all other sessions (or all including current)",
        tags: ["Eleuthia Auth"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaAuthModel.revokeSessionResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaAuthModel.unauthorizedError,
      },
    },
    async ({ query, cookie, session: userSession }) => {
      const user = userSession.requireUser()
      const includeCurrent = Boolean(query.includeCurrent)
      const revokedCount = await SessionServ.revokeAllUserSessions(user.id, includeCurrent ? null : userSession.sessionId)
      if (includeCurrent) {
        clearSessionCookies(cookie as unknown as SessionCookieBag)
      }
      return {
        success: true,
        message: includeCurrent ? "All sessions revoked" : "All other sessions revoked",
        revokedCount,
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
        summary: "Change user password (revokes all sessions)",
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
    async ({ body, cookie, session: userSession }) => {
      const user = userSession.requireUser()
      const res = await EleuthiaAuthServ.changePassword(user.id, body)
      clearSessionCookies(cookie as unknown as SessionCookieBag)
      return res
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
        summary: "Reset password with token (revokes all sessions)",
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
