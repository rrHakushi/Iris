import { akaromiVaultServ } from "./vault.impl"
import type { ImportVaultBody } from "./vault.impl"
export { AkaromiVaultService, akaromiVaultServ } from "./vault.impl"
export type { ImportCipherItem, ImportVaultBody } from "./vault.impl"

/**
 * Static facade preserving legacy callers.
 */
export abstract class AkaromiVaultServ {
  static async syncVault(userId: string, since?: string) {
    return await akaromiVaultServ.syncVault(userId, since)
  }

  static async exportVault(userId: string) {
    return await akaromiVaultServ.exportVault(userId)
  }

  static async importVault(userId: string, body: ImportVaultBody) {
    return await akaromiVaultServ.importVault(userId, body)
  }
}
