import { browser } from "wxt/browser"

const PIN_KEY = "akaromi_pin_record"

export async function getPinUnlockRecord(_userId: string) {
  const s = await browser.storage.local.get([PIN_KEY]).catch(() => ({}) as Record<string, any>)
  return s[PIN_KEY] || null
}

export async function savePinUnlockRecord(_userId: string, record: unknown) {
  await browser.storage.local.set({ [PIN_KEY]: record }).catch(() => {})
}

export async function deletePinUnlockRecord(_userId: string) {
  await browser.storage.local.remove([PIN_KEY]).catch(() => {})
}
