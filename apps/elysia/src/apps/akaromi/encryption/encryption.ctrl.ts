import { HTTP_STATUS } from "../../../constants"
import { Elysia } from "elysia"
import { session } from "../../../core/plugins/session"
import { AkaromiEncryptionModel } from "./encryption.model"
import { AkaromiEncryptionServ } from "./encryption.serv"

export const akaromiEncryption = new Elysia({ prefix: "/akaromi/encryption" })
  .use(session())

  // --- 1. GET /akaromi/encryption/keys (Get user encryption keys & salt) ---
  .get(
    "/keys",
    {
      detail: {
        summary: "Get user post-quantum encryption keys and cryptographic salt",
        tags: ["Akaromi Encryption"],
      },
      response: {
        [HTTP_STATUS.OK]: AkaromiEncryptionModel.encryptionKeysResponse,
        [HTTP_STATUS.BAD_REQUEST]: AkaromiEncryptionModel.badRequestError,
        [HTTP_STATUS.UNAUTHORIZED]: AkaromiEncryptionModel.unauthorizedError,
        [HTTP_STATUS.NOT_FOUND]: AkaromiEncryptionModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]:
          AkaromiEncryptionModel.validationError,
      },
    },
    async ({ session: userSession }) => {
      const user = userSession.requireUser()
      return await AkaromiEncryptionServ.getEncryptionKeys(user.id)
    }
  )

export default akaromiEncryption
