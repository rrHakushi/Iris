import { HTTP_STATUS } from "../../../constants"
import { Elysia } from "elysia"
import { verifyOAuthStateToken } from "@NamelessLiberty/connections"
import { session } from "../../../core/plugins/session"
import { EleuthiaConnectionsModel } from "./connections.model"
import { EleuthiaConnectionsServ } from "./connections.serv"
import { Unauthorized, BadRequest } from "../../../core/errors/http-errors"
import { validateReturnToUrl } from "../../../core/utils/network"

export const eleuthiaConnections = new Elysia({
  prefix: "/eleuthia/connections",
})
  .use(session())

  // --- 1. GET /eleuthia/connections (Get connected accounts - 10 per page default) ---
  .get(
    "/",
    {
      query: EleuthiaConnectionsModel.listConnectionsQuery,
      detail: {
        summary:
          "Get paginated connected accounts for authenticated user (10 per page default)",
        tags: ["Eleuthia Connections"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaConnectionsModel.listConnectionsResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaConnectionsModel.unauthorizedError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaConnectionsModel.validationError,
      },
    },
    async ({ query, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaConnectionsServ.listConnections(user.id, query)
    }
  )

  // --- 1b. POST /eleuthia/connections (Create connection with API Key / credentials) ---
  .post(
    "/",
    {
      body: EleuthiaConnectionsModel.createConnectionBody,
      detail: {
        summary:
          "Create or update connected account with manual credentials or API Key",
        tags: ["Eleuthia Connections"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaConnectionsModel.createConnectionResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaConnectionsModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaConnectionsModel.unauthorizedError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaConnectionsModel.validationError,
      },
    },
    async ({ body, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaConnectionsServ.createManualConnection(user.id, body)
    }
  )

  // --- 2. GET /eleuthia/connections/providers (Get available third-party providers) ---
  .get(
    "/providers",
    {
      detail: {
        summary:
          "Get available third-party integration providers and capability matrix",
        tags: ["Eleuthia Connections"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaConnectionsModel.listProvidersResponse,
      },
    },
    async () => {
      return EleuthiaConnectionsServ.listProviders()
    }
  )

  // --- 2b. GET /eleuthia/connections/search (Search media via provider proxy) ---
  .get(
    "/search",
    {
      query: EleuthiaConnectionsModel.searchQuery,
      detail: {
        summary:
          "Search media or lookup external item ID via third-party provider proxy",
        tags: ["Eleuthia Connections"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaConnectionsModel.searchResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaConnectionsModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaConnectionsModel.unauthorizedError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaConnectionsModel.validationError,
      },
    },
    async ({ query, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaConnectionsServ.searchProxy(user.id, query)
    }
  )

  // --- 3. GET /eleuthia/connections/:connectionId/auth (Get OAuth initiation URL for provider) ---
  .get(
    "/:connectionId/auth",
    {
      params: EleuthiaConnectionsModel.connectionParam,
      query: EleuthiaConnectionsModel.getAuthUrlQuery,
      detail: {
        summary:
          "Get OAuth initiation URL and CSRF state token for target connection or provider",
        tags: ["Eleuthia Connections"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaConnectionsModel.getAuthUrlResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaConnectionsModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaConnectionsModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaConnectionsModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaConnectionsModel.validationError,
      },
    },
    async ({ params, query, cookie, session: userSession }) => {
      const user = userSession.requireUser()
      const authResult = await EleuthiaConnectionsServ.getAuthUrl(
        user.id,
        params.connectionId,
        query
      )

      const stateCookie = (
        cookie as {
          oauth_state?: {
            value?: string
            set?: (opts: Record<string, unknown>) => void
            remove?: () => void
          }
        }
      )?.oauth_state
      if (authResult.state && stateCookie) {
        stateCookie.set?.({
          value: authResult.state,
          httpOnly: true,
          sameSite: "lax",
          path: "/",
          maxAge: 600,
        })
      }

      return authResult
    }
  )

  // --- 4. GET /eleuthia/connections/:connectionId/callback (OAuth callback handler) ---
  .get(
    "/:connectionId/callback",
    {
      params: EleuthiaConnectionsModel.connectionParam,
      query: EleuthiaConnectionsModel.callbackQuery,
      detail: {
        summary:
          "OAuth callback handler to exchange code and persist encrypted tokens",
        tags: ["Eleuthia Connections"],
      },
    },
    async ({ params, query, cookie, request, session: userSession }) => {
      const stateCookie = (
        cookie as {
          oauth_state?: {
            value?: string
            remove?: () => void
          }
        }
      )?.oauth_state
      const cookieState = stateCookie?.value
      const rawState = query.state || cookieState
      const statePayload = rawState ? verifyOAuthStateToken(rawState) : null

      // Check for OAuth error from provider
      if (query.error) {
        if (request.headers.get("accept")?.includes("text/html")) {
          const redirectUrl = validateReturnToUrl(
            statePayload?.returnTo,
            "http://localhost:3000/settings?tab=connections"
          )
          redirectUrl.searchParams.set("tab", "connections")
          redirectUrl.searchParams.set(
            "error",
            query.error_description || query.error
          )
          return Response.redirect(redirectUrl.toString(), HTTP_STATUS.FOUND)
        }
        throw new BadRequest(query.error_description || query.error)
      }

      const userId = userSession.user?.id || statePayload?.userId
      if (!userId) {
        throw new Unauthorized("Authentication required")
      }

      const effectiveQuery = {
        ...query,
        state: rawState || query.state,
      }

      const result = await EleuthiaConnectionsServ.handleOAuthCallback(
        userId,
        params.connectionId,
        effectiveQuery
      )

      if (stateCookie) {
        try {
          stateCookie.remove?.()
        } catch {
          /* ignored */
        }
      }

      if (request.headers.get("accept")?.includes("text/html")) {
        const redirectUrl = validateReturnToUrl(
          statePayload?.returnTo,
          "http://localhost:3000/settings?tab=connections"
        )
        redirectUrl.searchParams.set("tab", "connections")
        redirectUrl.searchParams.set(
          "connected",
          params.connectionId.toLowerCase()
        )
        return Response.redirect(redirectUrl.toString(), HTTP_STATUS.FOUND)
      }

      return result
    }
  )

  // --- 4b. GET /eleuthia/connections/callback (Fallback OAuth callback handler) ---
  .get(
    "/callback",
    {
      query: EleuthiaConnectionsModel.callbackQuery,
      detail: {
        summary:
          "Fallback OAuth callback handler to exchange code and persist encrypted tokens",
        tags: ["Eleuthia Connections"],
      },
    },
    async ({ query, cookie, request, session: userSession }) => {
      const stateCookie = (
        cookie as {
          oauth_state?: {
            value?: string
            remove?: () => void
          }
        }
      )?.oauth_state
      const cookieState = stateCookie?.value
      const rawState = query.state || cookieState
      const statePayload = rawState ? verifyOAuthStateToken(rawState) : null

      if (query.error) {
        if (request.headers.get("accept")?.includes("text/html")) {
          const redirectUrl = validateReturnToUrl(
            statePayload?.returnTo,
            "http://localhost:3000/settings?tab=connections"
          )
          redirectUrl.searchParams.set("tab", "connections")
          redirectUrl.searchParams.set(
            "error",
            query.error_description || query.error
          )
          return Response.redirect(redirectUrl.toString(), HTTP_STATUS.FOUND)
        }
        throw new BadRequest(query.error_description || query.error)
      }

      const userId = userSession.user?.id || statePayload?.userId
      if (!userId) {
        throw new Unauthorized("Authentication required")
      }

      const providerKey = statePayload?.provider?.toLowerCase() || "connection"
      const effectiveQuery = {
        ...query,
        state: rawState || query.state,
      }

      const result = await EleuthiaConnectionsServ.handleOAuthCallback(
        userId,
        providerKey,
        effectiveQuery
      )

      if (stateCookie) {
        try {
          stateCookie.remove?.()
        } catch {
          /* ignored */
        }
      }

      if (request.headers.get("accept")?.includes("text/html")) {
        const redirectUrl = validateReturnToUrl(
          statePayload?.returnTo,
          "http://localhost:3000/settings?tab=connections"
        )
        redirectUrl.searchParams.set("tab", "connections")
        redirectUrl.searchParams.set("connected", providerKey)
        return Response.redirect(redirectUrl.toString(), HTTP_STATUS.FOUND)
      }

      return result
    }
  )

  // --- 5. POST /eleuthia/connections/:connectionId/sync (Trigger manual sync with provider) ---
  .post(
    "/:connectionId/sync",
    {
      params: EleuthiaConnectionsModel.connectionParam,
      detail: {
        summary:
          "Trigger immediate synchronization of library or watchlist from provider",
        tags: ["Eleuthia Connections"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaConnectionsModel.syncResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaConnectionsModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaConnectionsModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaConnectionsModel.validationError,
      },
    },
    async ({ params, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaConnectionsServ.syncConnection(
        user.id,
        params.connectionId
      )
    }
  )

  // --- 6. POST /eleuthia/connections/:connectionId/test (Test connection to provider) ---
  .post(
    "/:connectionId/test",
    {
      params: EleuthiaConnectionsModel.connectionParam,
      detail: {
        summary:
          "Test connection health and validity against external provider API",
        tags: ["Eleuthia Connections"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaConnectionsModel.testConnectionResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaConnectionsModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaConnectionsModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaConnectionsModel.validationError,
      },
    },
    async ({ params, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaConnectionsServ.testConnection(
        user.id,
        params.connectionId
      )
    }
  )

  // --- 7. GET /eleuthia/connections/:connectionId (Get connected account info) ---
  .get(
    "/:connectionId",
    {
      params: EleuthiaConnectionsModel.connectionParam,
      detail: {
        summary:
          "Get single connected account info strictly by connection ID (UUID)",
        tags: ["Eleuthia Connections"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaConnectionsModel.singleConnectionResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaConnectionsModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaConnectionsModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaConnectionsModel.validationError,
      },
    },
    async ({ params, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaConnectionsServ.getConnection(
        user.id,
        params.connectionId
      )
    }
  )

  // --- 8. PATCH /eleuthia/connections/:connectionId (Update connected account settings) ---
  .patch(
    "/:connectionId",
    {
      params: EleuthiaConnectionsModel.connectionParam,
      body: EleuthiaConnectionsModel.updateConnectionBody,
      detail: {
        summary:
          "Update integration settings or profile info strictly by connection ID (UUID)",
        tags: ["Eleuthia Connections"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaConnectionsModel.updateConnectionResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaConnectionsModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaConnectionsModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaConnectionsModel.validationError,
      },
    },
    async ({ params, body, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaConnectionsServ.updateConnection(
        user.id,
        params.connectionId,
        body
      )
    }
  )

  // --- 9. DELETE /eleuthia/connections/:connectionId (Disconnect account) ---
  .delete(
    "/:connectionId",
    {
      params: EleuthiaConnectionsModel.connectionParam,
      detail: {
        summary:
          "Disconnect and delete integration record strictly by connection ID (UUID)",
        tags: ["Eleuthia Connections"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaConnectionsModel.deleteConnectionResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaConnectionsModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaConnectionsModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          EleuthiaConnectionsModel.validationError,
      },
    },
    async ({ params, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaConnectionsServ.deleteConnection(
        user.id,
        params.connectionId
      )
    }
  )

export default eleuthiaConnections
