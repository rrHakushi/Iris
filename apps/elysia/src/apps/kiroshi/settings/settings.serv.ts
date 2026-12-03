import { kiroshiSettingsServ } from "./settings.impl"
export { KiroshiSettingsService, kiroshiSettingsServ } from "./settings.impl"

/**
 * Static facade preserving legacy callers.
 */
export abstract class KiroshiSettingsServ {
  static async getSettings(userId: string) {
    return await kiroshiSettingsServ.getSettings(userId)
  }

  static async updateSettings(
    userId: string,
    body: { historyEnabled: boolean }
  ) {
    return await kiroshiSettingsServ.updateSettings(userId, body)
  }
}
