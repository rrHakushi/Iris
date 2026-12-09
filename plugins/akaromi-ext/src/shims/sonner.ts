import type React from "react"
import type { AlertBusInput } from "@NamelessLiberty/hephaestus"

type AddAlertFn = (alert: AlertBusInput) => string
type RemoveAlertFn = (id: string) => void

let registeredAddAlert: AddAlertFn | null = null
let registeredRemoveAlert: RemoveAlertFn | null = null

export function registerAlertBusHandlers(addAlert: AddAlertFn, removeAlert: RemoveAlertFn) {
  registeredAddAlert = addAlert
  registeredRemoveAlert = removeAlert
  return () => {
    if (registeredAddAlert === addAlert) registeredAddAlert = null
    if (registeredRemoveAlert === removeAlert) registeredRemoveAlert = null
  }
}

export interface ExternalToast {
  id?: string | number
  description?: React.ReactNode
  duration?: number
}

function push(message: React.ReactNode, priority: AlertBusInput["priority"], opts?: ExternalToast): string | number {
  if (!registeredAddAlert) return opts?.id ?? ""
  const hasDesc = Boolean(opts?.description)
  return registeredAddAlert({
    id: opts?.id !== undefined ? String(opts.id) : undefined,
    priority,
    duration: opts?.duration ?? 3500,
    header: hasDesc ? message : undefined,
    body: hasDesc ? opts?.description : message,
  })
}

export const toast = Object.assign(
  (message: React.ReactNode, opts?: ExternalToast) => push(message, "low", opts),
  {
    success: (message: React.ReactNode, opts?: ExternalToast) => push(message, "low", opts),
    info: (message: React.ReactNode, opts?: ExternalToast) => push(message, "low", opts),
    warning: (message: React.ReactNode, opts?: ExternalToast) => push(message, "high", opts),
    error: (message: React.ReactNode, opts?: ExternalToast) => push(message, "extreme", opts),
    loading: (message: React.ReactNode, opts?: ExternalToast) => push(message, "low", opts),
    dismiss: (id?: string | number) => {
      if (id !== undefined && registeredRemoveAlert) {
        registeredRemoveAlert(String(id))
      }
    },
  }
)

export function Toaster() {
  return null
}
