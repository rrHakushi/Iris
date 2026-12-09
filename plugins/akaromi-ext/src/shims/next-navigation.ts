import { useSyncExternalStore } from "react"

let currentPath = "/akaromi/vault"
let currentParams = new URLSearchParams()
const listeners = new Set<() => void>()

function emit() {
  listeners.forEach((fn) => fn())
}

export function setExtPathname(path: string) {
  currentPath = path
  emit()
}

export function setRestoredMfaParams(mfaTicket: string, allowedMfaTypes: string[]) {
  const next = new URLSearchParams()
  if (mfaTicket) {
    next.set("mfaTicket", mfaTicket)
    next.set("mfaTypes", (allowedMfaTypes || ["totp"]).join(","))
  }
  currentParams = next
  emit()
}

export function clearRestoredMfaParams() {
  currentParams = new URLSearchParams()
  emit()
}

export function usePathname(): string {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => currentPath,
    () => currentPath
  )
}

export function useRouter() {
  return {
    push: (url: string) => setExtPathname(url),
    replace: (url: string) => setExtPathname(url),
    back: () => {},
    prefetch: async () => {},
    refresh: () => emit(),
  }
}

export function useSearchParams() {
  return currentParams
}
