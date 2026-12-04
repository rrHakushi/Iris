import { Elysia } from "elysia"
import { HTTP_STATUS } from "../../../constants"
import { session } from "../../../core/plugins/session"
import { getDomainConfig } from "../../../core/utils/domain"
import { setSessionCookies } from "../../../core/utils/session-cookies"
import type { SessionCookieBag } from "../../../core/utils/session-cookies"
import { EleuthiaOAuthLoginModel } from "./oauth-login.model"
import { EleuthiaOAuthLoginServ } from "./oauth-login.serv"

const OAUTH_STATE_COOKIE = "oauth_login_state"

export const eleuthiaOAuthLogin = new Elysia({ prefix: "/eleuthia/auth/oauth" })
  .use(session())

  // GET /eleuthia/auth/oauth/providers
  .get(
    "/providers",
    {
      detail: {
        summary: "List configured external OAuth login providers",
        tags: ["Eleuthia OAuth Login"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaOAuthLoginModel.providersResponse,
      },
    },
    () => {
      return {
        success: true,
        providers: EleuthiaOAuthLoginServ.listConfiguredProviders(),
      }
    }
  )

  // GET /eleuthia/auth/oauth/accounts
  .get(
    "/accounts",
    {
      detail: {
        summary: "List linked external OAuth accounts for authenticated user",
        tags: ["Eleuthia OAuth Login"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaOAuthLoginModel.accountsResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaOAuthLoginModel.unauthorizedError,
      },
    },
    async ({ session: userSession }) => {
      const user = userSession.requireUser()
      const accounts = await EleuthiaOAuthLoginServ.listUserAccounts(user.id)
      return {
        success: true,
        accounts,
      }
    }
  )

  // DELETE /eleuthia/auth/oauth/accounts/:provider
  .delete(
    "/accounts/:provider",
    {
      params: EleuthiaOAuthLoginModel.providerParam,
      detail: {
        summary: "Unlink an external OAuth login provider",
        tags: ["Eleuthia OAuth Login"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaOAuthLoginModel.unlinkResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaOAuthLoginModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaOAuthLoginModel.notFoundError,
      },
    },
    async ({ params: { provider }, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaOAuthLoginServ.unlinkAccount(user.id, provider)
    }
  )

  // GET /eleuthia/auth/oauth/:provider/start
  .get(
    "/:provider/start",
    {
      params: EleuthiaOAuthLoginModel.providerParam,
      query: EleuthiaOAuthLoginModel.startQuery,
      detail: {
        summary: "Start external OAuth login or account linking flow",
        tags: ["Eleuthia OAuth Login"],
      },
    },
    async ({ params: { provider }, query, cookie, session: userSession, set }) => {
      const mode = query.mode === "link" ? "link" : "login"
      const user = userSession.getUser()
      const { redirectUrl, state } = await EleuthiaOAuthLoginServ.startFlow({
        providerId: provider,
        mode,
        userId: user?.id,
        callbackUrl: query.callbackUrl,
      })

      const { isSecure, cookieDomain } = getDomainConfig()
      const stateCookie = (cookie as Record<string, { set?: (opts: Record<string, unknown>) => void }>)[OAUTH_STATE_COOKIE]
      stateCookie?.set?.({
        value: state,
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: isSecure,
        maxAge: 600,
        ...(cookieDomain ? { domain: cookieDomain } : {}),
      })

      set.status = HTTP_STATUS.FOUND
      set.headers.Location = redirectUrl
      return ""
    }
  )

  // GET /eleuthia/auth/oauth/:provider/callback
  .get(
    "/:provider/callback",
    {
      params: EleuthiaOAuthLoginModel.providerParam,
      query: EleuthiaOAuthLoginModel.callbackQuery,
      detail: {
        summary: "Handle external OAuth provider callback",
        tags: ["Eleuthia OAuth Login"],
      },
    },
    async ({ params: { provider }, query, cookie, request, set }) => {
      const cookieBag = cookie as unknown as SessionCookieBag & Record<string, { value?: unknown; set?: (opts: Record<string, unknown>) => void }>
      const stateCookie = cookieBag[OAUTH_STATE_COOKIE]
      const cookieState = typeof stateCookie?.value === "string" ? stateCookie.value : undefined

      const result = await EleuthiaOAuthLoginServ.handleCallback({
        providerId: provider,
        code: query.code,
        state: query.state,
        cookieState,
        error: query.error,
        request,
      })

      const { isSecure, cookieDomain } = getDomainConfig()
      stateCookie?.set?.({
        value: "",
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: isSecure,
        maxAge: 0,
        expires: new Date(0),
        ...(cookieDomain ? { domain: cookieDomain } : {}),
      })

      if (result.sessionTokens) {
        setSessionCookies(cookieBag, result.sessionTokens)
      }

      set.status = HTTP_STATUS.FOUND
      set.headers.Location = result.redirectUrl
      return ""
    }
  )

export default eleuthiaOAuthLogin
