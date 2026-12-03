import { TIME, HTTP_STATUS } from "../../../constants"
import { Elysia } from "elysia"
import { session } from "../../../core/plugins/session"
import { EleuthiaQcModel } from "./qc.model"
import { EleuthiaQcServ } from "./qc.serv"
import { getDomainConfig } from "../../../core/utils/domain"

export const eleuthiaQc = new Elysia({ prefix: "/eleuthia/auth/qc" })
  .use(session())

  // POST /eleuthia/auth/qc/generate
  .post(
    "/generate",
    {
      body: EleuthiaQcModel.generateBody,
      detail: {
        summary: "Generate quick connect session/code",
        tags: ["Eleuthia Quick Connect"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaQcModel.generateResponse,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaQcModel.validationError,
      },
    },
    async ({ body }) => {
      return await EleuthiaQcServ.generateSession(body)
    }
  )

  // POST /eleuthia/auth/qc/approve
  .post(
    "/approve",
    {
      body: EleuthiaQcModel.approveBody,
      detail: {
        summary: "Approve quick connect login",
        tags: ["Eleuthia Quick Connect"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaQcModel.approveResponse,
        [HTTP_STATUS.BAD_REQUEST]: EleuthiaQcModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: EleuthiaQcModel.unauthorizedError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaQcModel.validationError,
      },
    },
    async ({ body, session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaQcServ.approveSession(user.id, body)
    }
  )

  // GET /eleuthia/auth/qc/status
  .get(
    "/status",
    {
      query: EleuthiaQcModel.statusQuery,
      detail: {
        summary: "Get quick connect session status",
        tags: ["Eleuthia Quick Connect"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaQcModel.statusResponse,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: EleuthiaQcModel.validationError,
      },
    },
    async ({ query, cookie: { session: sessionCookie } }) => {
      const res = await EleuthiaQcServ.checkStatus(query.sessionToken)
      if (res.status === "approved" && res.token && sessionCookie) {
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

export default eleuthiaQc
