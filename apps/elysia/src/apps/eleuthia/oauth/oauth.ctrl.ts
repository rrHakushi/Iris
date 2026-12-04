import { HTTP_STATUS } from "../../../constants"
import { Elysia, t } from "elysia"
import { session } from "../../../core/plugins/session"
import { EleuthiaOAuthModel } from "./oauth.model"
import { EleuthiaOAuthServ } from "./oauth.serv"

export const eleuthiaOAuth = new Elysia({ prefix: "/eleuthia/oauth" })
  .use(session())

  // ===========================================================================
  // OAuth 2.0 / OIDC Authorization & Tokens
  // ===========================================================================

  // GET /eleuthia/oauth/authorize
  .get(
    "/authorize",
    {
      query: EleuthiaOAuthModel.authorizeQuery,
      detail: {
        summary: "OAuth authorization endpoint (consent / prompt)",
        description: "Validates client application credentials and returns details for the user consent screen.",
        tags: ["Eleuthia OAuth Provider"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaOAuthModel.authorizeGetResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaOAuthModel.badRequestError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaOAuthModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaOAuthModel.validationError,
      },
    },
    async ({ query, session: userSession }) => {
      const user = userSession.getUser()
      return await EleuthiaOAuthServ.getAuthorize(query, user)
    }
  )

  // POST /eleuthia/oauth/authorize
  .post(
    "/authorize",
    {
      body: EleuthiaOAuthModel.authorizeBody,
      detail: {
        summary: "Process OAuth authorization grant",
        description: "Records user approval and issues an authorization code redirecting to the application callback.",
        tags: ["Eleuthia OAuth Provider"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaOAuthModel.authorizePostResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaOAuthModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaOAuthModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaOAuthModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaOAuthModel.validationError,
      },
    },
    async ({ body, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaOAuthServ.postAuthorize(body, user)
    }
  )

  // POST /eleuthia/oauth/token
  .post(
    "/token",
    {
      body: EleuthiaOAuthModel.tokenBody,
      detail: {
        summary: "Exchange authorization code for token",
        description: "RFC 6749 Token endpoint supporting authorization_code, refresh_token, and client_credentials grants.",
        tags: ["Eleuthia OAuth Provider"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaOAuthModel.tokenResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaOAuthModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaOAuthModel.unauthorizedError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaOAuthModel.validationError,
      },
    },
    async ({ body, request }) => {
      const authHeader = request.headers.get("authorization")
      return await EleuthiaOAuthServ.postToken(body, authHeader)
    }
  )

  // GET /eleuthia/oauth/userinfo
  .get(
    "/userinfo",
    {
      detail: {
        summary: "Get userinfo profile for access token",
        description: "OpenID Connect UserInfo endpoint returning identity profile claims.",
        tags: ["Eleuthia OAuth Provider"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaOAuthModel.userinfoResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaOAuthModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaOAuthModel.notFoundError,
      },
    },
    async ({ session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaOAuthServ.getUserinfo(user)
    }
  )

  // POST /eleuthia/oauth/userinfo
  .post(
    "/userinfo",
    {
      detail: {
        summary: "Get userinfo profile for access token (POST)",
        description: "OpenID Connect UserInfo endpoint (POST per OIDC Core 5.3.1).",
        tags: ["Eleuthia OAuth Provider"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaOAuthModel.userinfoResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaOAuthModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaOAuthModel.notFoundError,
      },
    },
    async ({ session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaOAuthServ.getUserinfo(user)
    }
  )

  // POST /eleuthia/oauth/revoke
  .post(
    "/revoke",
    {
      body: EleuthiaOAuthModel.revokeBody,
      detail: {
        summary: "Revoke OAuth token",
        description: "RFC 7009 Token Revocation endpoint to invalidate access or refresh tokens.",
        tags: ["Eleuthia OAuth Provider"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaOAuthModel.revokeResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaOAuthModel.badRequestError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaOAuthModel.validationError,
      },
    },
    async ({ body }) => {
      return await EleuthiaOAuthServ.postRevoke(body)
    }
  )

  // POST /eleuthia/oauth/introspect
  .post(
    "/introspect",
    {
      body: EleuthiaOAuthModel.introspectBody,
      detail: {
        summary: "Introspect OAuth token",
        description: "RFC 7662 Token Introspection endpoint returning token active state, scopes, and identity metadata.",
        tags: ["Eleuthia OAuth Provider"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaOAuthModel.introspectResponse,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaOAuthModel.validationError,
      },
    },
    async ({ body }) => {
      return await EleuthiaOAuthServ.postIntrospect(body)
    }
  )

  // POST /eleuthia/oauth/register
  .post(
    "/register",
    {
      body: EleuthiaOAuthModel.registerClientBody,
      detail: {
        summary: "Dynamic client registration",
        description: "RFC 7591 Dynamic Client Registration endpoint for automated application registration.",
        tags: ["Eleuthia OAuth Provider"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaOAuthModel.registerClientResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaOAuthModel.badRequestError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaOAuthModel.validationError,
      },
    },
    async ({ body, session: userSession }) => {
      const user = userSession.getUser()
      return await EleuthiaOAuthServ.postRegisterClient(body, user)
    }
  )

  // ===========================================================================
  // Developer Apps Management
  // ===========================================================================

  // GET /eleuthia/oauth/apps
  .get(
    "/apps",
    {
      detail: {
        summary: "List registered OAuth applications",
        description: "Lists all OAuth client applications registered by the authenticated user.",
        tags: ["Eleuthia OAuth Apps"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaOAuthModel.listAppsResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaOAuthModel.unauthorizedError,
      },
    },
    async ({ session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaOAuthServ.listApps(user.id)
    }
  )

  // POST /eleuthia/oauth/apps
  .post(
    "/apps",
    {
      body: EleuthiaOAuthModel.createAppBody,
      detail: {
        summary: "Create new OAuth application",
        description: "Registers a new OAuth client application and returns its credentials.",
        tags: ["Eleuthia OAuth Apps"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaOAuthModel.createAppResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaOAuthModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaOAuthModel.unauthorizedError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaOAuthModel.validationError,
      },
    },
    async ({ body, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaOAuthServ.createApp(user.id, body)
    }
  )

  // GET /eleuthia/oauth/apps/:id
  .get(
    "/apps/:id",
    {
      params: t.Object({
        id: t.String({ description: "Application database ID or Client ID" }),
      }),
      detail: {
        summary: "Get OAuth application details",
        description: "Retrieves metadata for an application owned by the authenticated user.",
        tags: ["Eleuthia OAuth Apps"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaOAuthModel.appDetailsResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaOAuthModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaOAuthModel.notFoundError,
      },
    },
    async ({ params: { id }, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaOAuthServ.getApp(user.id, id)
    }
  )

  // PATCH /eleuthia/oauth/apps/:id
  .patch(
    "/apps/:id",
    {
      params: t.Object({
        id: t.String({ description: "Application database ID or Client ID" }),
      }),
      body: EleuthiaOAuthModel.updateAppBody,
      detail: {
        summary: "Update OAuth application",
        description: "Modifies application configuration, redirect URIs, or display information.",
        tags: ["Eleuthia OAuth Apps"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaOAuthModel.appDetailsResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaOAuthModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaOAuthModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaOAuthModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaOAuthModel.validationError,
      },
    },
    async ({ params: { id }, body, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaOAuthServ.updateApp(user.id, id, body)
    }
  )

  // PUT /eleuthia/oauth/apps/:id
  .put(
    "/apps/:id",
    {
      params: t.Object({
        id: t.String({ description: "Application database ID or Client ID" }),
      }),
      body: EleuthiaOAuthModel.updateAppBody,
      detail: {
        summary: "Update OAuth application",
        description: "Modifies application configuration, redirect URIs, or display information.",
        tags: ["Eleuthia OAuth Apps"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaOAuthModel.appDetailsResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaOAuthModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaOAuthModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaOAuthModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaOAuthModel.validationError,
      },
    },
    async ({ params: { id }, body, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaOAuthServ.updateApp(user.id, id, body)
    }
  )

  // DELETE /eleuthia/oauth/apps/:id
  .delete(
    "/apps/:id",
    {
      params: t.Object({
        id: t.String({ description: "Application database ID or Client ID" }),
      }),
      detail: {
        summary: "Delete OAuth application",
        description: "Permanently deletes an OAuth application and revokes all issued tokens.",
        tags: ["Eleuthia OAuth Apps"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaOAuthModel.deleteAppResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaOAuthModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaOAuthModel.notFoundError,
      },
    },
    async ({ params: { id }, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaOAuthServ.deleteApp(user.id, id)
    }
  )

  // POST /eleuthia/oauth/apps/:id/regenerate-secret
  .post(
    "/apps/:id/regenerate-secret",
    {
      params: t.Object({
        id: t.String({ description: "Application database ID or Client ID" }),
      }),
      detail: {
        summary: "Regenerate OAuth application client secret",
        description: "Invalidates existing client secret and generates a new secret.",
        tags: ["Eleuthia OAuth Apps"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaOAuthModel.regenerateSecretResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaOAuthModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaOAuthModel.notFoundError,
      },
    },
    async ({ params: { id }, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaOAuthServ.regenerateSecret(user.id, id)
    }
  )

  // ===========================================================================
  // User Authorizations Management
  // ===========================================================================

  // GET /eleuthia/oauth/authorizations
  .get(
    "/authorizations",
    {
      detail: {
        summary: "List user authorized OAuth applications",
        description: "Lists all third-party applications the authenticated user has granted access to.",
        tags: ["Eleuthia OAuth Grants"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaOAuthModel.listAuthorizationsResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaOAuthModel.unauthorizedError,
      },
    },
    async ({ session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaOAuthServ.listAuthorizations(user.id)
    }
  )

  // DELETE /eleuthia/oauth/authorizations/:id
  .delete(
    "/authorizations/:id",
    {
      params: t.Object({
        id: t.String({
          description: "Authorization ID or Client ID to revoke",
        }),
      }),
      detail: {
        summary: "Revoke authorized OAuth application",
        description: "Revokes access for a third-party application and invalidates all associated tokens.",
        tags: ["Eleuthia OAuth Grants"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaOAuthModel.revokeAuthorizationResponse,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaOAuthModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: EleuthiaOAuthModel.notFoundError,
      },
    },
    async ({ params: { id }, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaOAuthServ.revokeAuthorization(user.id, id)
    }
  )

export default eleuthiaOAuth
