import { HTTP_STATUS } from "../../../constants"
import { Elysia } from "elysia"
import { session } from "../../../core/plugins/session"
import { KiroshiSettingsModel } from "./settings.model"
import { KiroshiSettingsServ } from "./settings.serv"

export const kiroshiSettings = new Elysia({ prefix: "/kiroshi/settings" })
  .use(session())

  // --- 1. GET /kiroshi/settings (Get search engine settings & preferences) ---
  .get(
    "/",
    {
      detail: {
        summary:
          "Get search engine settings and preferences for authenticated user",
        tags: ["Kiroshi Settings"],
      },
      response: {
        [HTTP_STATUS.OK]: KiroshiSettingsModel.settingsResponse,
        [HTTP_STATUS.UNAUTHORIZED]: KiroshiSettingsModel.unauthorizedError,
      },
    },
    async ({ session: userSession }) => {
      const user = userSession.requireUser()
      return await KiroshiSettingsServ.getSettings(user.id)
    }
  )

  // --- 2. PATCH /kiroshi/settings (Update search engine settings & preferences) ---
  .patch(
    "/",
    {
      body: KiroshiSettingsModel.updateSettingsBody,
      detail: {
        summary:
          "Update search engine settings and preferences (e.g. historyEnabled)",
        tags: ["Kiroshi Settings"],
      },
      response: {
        [HTTP_STATUS.OK]: KiroshiSettingsModel.updateSettingsResponse,
        [HTTP_STATUS.BAD_REQUEST]: KiroshiSettingsModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: KiroshiSettingsModel.unauthorizedError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          KiroshiSettingsModel.validationError,
      },
    },
    async ({ body, session: userSession }) => {
      const user = userSession.requireUser()
      return await KiroshiSettingsServ.updateSettings(user.id, body)
    }
  )

export default kiroshiSettings
