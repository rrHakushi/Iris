const LOCK_ZOOM_STORAGE_KEY = "iris-lock-zoom"
const DEFAULT_VIEWPORT_CONTENT = "width=device-width, initial-scale=1, viewport-fit=cover"
const LOCKED_VIEWPORT_CONTENT = "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover"

export function getLockZoomEnabled(): boolean {
  if (typeof window === "undefined") return false
  try {
    return window.localStorage.getItem(LOCK_ZOOM_STORAGE_KEY) === "true"
  } catch {
    return false
  }
}

export function applyLockZoom(locked: boolean): void {
  if (typeof document === "undefined") return
  let meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]')
  if (!meta) {
    meta = document.createElement("meta")
    meta.name = "viewport"
    document.head.appendChild(meta)
  }
  meta.content = locked ? LOCKED_VIEWPORT_CONTENT : DEFAULT_VIEWPORT_CONTENT
}

export function setLockZoomEnabled(locked: boolean): void {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(LOCK_ZOOM_STORAGE_KEY, String(locked))
    } catch {
      // Ignore storage failures
    }
  }
  applyLockZoom(locked)
}
