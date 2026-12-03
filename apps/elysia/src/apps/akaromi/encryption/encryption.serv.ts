import { akaromiEncryptionServ } from "./encryption.impl"
export {
  AkaromiEncryptionService,
  akaromiEncryptionServ,
} from "./encryption.impl"

/**
 * Static facade preserving legacy callers.
 */
export abstract class AkaromiEncryptionServ {
  static async getEncryptionKeys(userId: string) {
    return await akaromiEncryptionServ.getEncryptionKeys(userId)
  }
}
