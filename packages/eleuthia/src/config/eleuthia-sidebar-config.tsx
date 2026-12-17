"use client"

import { useMemo } from "react"
import type { SidebarConfig } from "@/types/sidebar-config"
import type { Session } from "@NamelessLiberty/eleuthia/context/session-context"

/**
 * Eleuthia (Account management) sidebar navigation configuration.
 * Special case: empty for now.
 */
export function getEleuthiaSidebarConfig(_session?: Session | null, _t?: (key: string) => string): SidebarConfig {
  return []
}

export function useEleuthiaSidebarConfig(session?: Session | null): SidebarConfig {
  return useMemo(() => getEleuthiaSidebarConfig(session), [session])
}

export const eleuthiaSidebarConfig: SidebarConfig = []
