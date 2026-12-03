import { HTTP_STATUS } from "../../../constants"
import { createHash } from "node:crypto"
import { Elysia } from "elysia"
import { prisma, toDate } from "@NamelessLiberty/db"
import { session } from "../../../core/plugins/session"
import { KiroshiSearchModel } from "./search.model"
import { KiroshiSearchServ } from "./search.serv"
import { Unauthorized } from "../../../core/errors/http-errors"

export const kiroshiSearch = new Elysia({ prefix: "/kiroshi" })
  .use(session())

  // --- 1. GET /kiroshi/search (Web search via SearXNG backend) ---
  .get(
    "/search",
    {
      query: KiroshiSearchModel.searchQuery,
      detail: {
        summary:
          "Web search proxying upstream SearXNG with encrypted history and caching",
        tags: ["Kiroshi Search"],
      },
      response: {
        [HTTP_STATUS.OK]: KiroshiSearchModel.searchResponse,
        [HTTP_STATUS.BAD_REQUEST]: KiroshiSearchModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: KiroshiSearchModel.unauthorizedError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: KiroshiSearchModel.validationError,
        [HTTP_STATUS.TOO_MANY_REQUESTS]:
          KiroshiSearchModel.tooManyRequestsError,
        [HTTP_STATUS.BAD_GATEWAY]: KiroshiSearchModel.badGatewayError,
      },
    },
    async ({ query, session: userSession, request }) => {
      // 1. Resolve user ID via session or ApiKey header
      let authenticatedUserId: string | null = null

      if (userSession.isAuthenticated && userSession.user) {
        authenticatedUserId = userSession.user.id
      } else {
        const authHeader = request.headers.get("authorization") || ""
        const xApiKey =
          request.headers.get("x-api-key") || request.headers.get("api-key")
        const apiKey =
          xApiKey ||
          (authHeader.startsWith("Bearer ")
            ? authHeader.slice("Bearer ".length).trim()
            : null)

        if (apiKey) {
          const hash = createHash("sha256").update(apiKey).digest("hex")
          const keyRecord = await prisma.orm.public.ApiKey.where({
            hash,
          }).first()
          if (
            keyRecord &&
            (!keyRecord.expiresAt ||
              toDate(keyRecord.expiresAt).getTime() > Date.now())
          ) {
            authenticatedUserId = keyRecord.userId
          }
        }
      }

      if (!authenticatedUserId) {
        throw new Unauthorized(
          "Authentication required via IRIS session or header (x-api-key / Authorization)."
        )
      }

      return await KiroshiSearchServ.search(authenticatedUserId, query)
    }
  )

  // --- 2. GET /kiroshi/suggestions (Web search autocomplete suggestions) ---
  .get(
    "/suggestions",
    {
      query: KiroshiSearchModel.suggestionsQuery,
      detail: {
        summary: "Get web search autocomplete suggestions from SearXNG",
        tags: ["Kiroshi Search"],
      },
      response: {
        [HTTP_STATUS.OK]: KiroshiSearchModel.suggestionsResponse,
        [HTTP_STATUS.BAD_REQUEST]: KiroshiSearchModel.badRequestError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: KiroshiSearchModel.validationError,
      },
    },
    async ({ query }) => {
      return await KiroshiSearchServ.getSuggestions(query)
    }
  )

export default kiroshiSearch
