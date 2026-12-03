import { HTTP_STATUS } from "../../../constants"
import { Elysia } from "elysia"
import { session } from "../../../core/plugins/session"
import { AkaromiVaultModel } from "./vault.model"
import { AkaromiVaultServ } from "./vault.serv"

export const akaromiVault = new Elysia({ prefix: "/akaromi" })
  .use(session())

  // --- 1. GET /akaromi/sync (Full vault sync state) ---
  .get(
    "/sync",
    {
      query: AkaromiVaultModel.syncQuery,
      detail: {
        summary: "Full or incremental vault synchronization state",
        tags: ["Akaromi Vault"],
      },
      response: {
        [HTTP_STATUS.OK]: AkaromiVaultModel.syncResponse,
        [HTTP_STATUS.BAD_REQUEST]: AkaromiVaultModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: AkaromiVaultModel.unauthorizedError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: AkaromiVaultModel.validationError,
      },
    },
    async ({ query, session: userSession }) => {
      const user = userSession.requireUser()
      return await AkaromiVaultServ.syncVault(user.id, query?.since)
    }
  )

  // --- 2. GET /akaromi/export (Export vault data) ---
  .get(
    "/export",
    {
      detail: {
        summary: "Export complete non-deleted vault data for backup",
        tags: ["Akaromi Vault"],
      },
      response: {
        [HTTP_STATUS.OK]: AkaromiVaultModel.exportResponse,
        [HTTP_STATUS.UNAUTHORIZED]: AkaromiVaultModel.unauthorizedError,
      },
    },
    async ({ session: userSession }) => {
      const user = userSession.requireUser()
      return await AkaromiVaultServ.exportVault(user.id)
    }
  )

  // --- 3. POST /akaromi/import (Import vault data) ---
  .post(
    "/import",
    {
      body: AkaromiVaultModel.importBody,
      detail: {
        summary: "Import vault folders and ciphers with tempId remapping",
        tags: ["Akaromi Vault"],
      },
      response: {
        [HTTP_STATUS.OK]: AkaromiVaultModel.importResponse,
        [HTTP_STATUS.BAD_REQUEST]: AkaromiVaultModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: AkaromiVaultModel.unauthorizedError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: AkaromiVaultModel.validationError,
      },
    },
    async ({ body, session: userSession }) => {
      const user = userSession.requireUser()
      return await AkaromiVaultServ.importVault(user.id, body)
    }
  )

export default akaromiVault
