"use client"

import * as React from "react"
import {
  IconAlertCircle,
  IconAlertTriangle,
  IconArrowLeft,
  IconArrowRight,
  IconBell,
  IconBolt,
  IconBook,
  IconBrandDiscord,
  IconBrandGithub,
  IconBulb,
  IconCheck,
  IconChevronDown,
  IconChevronRight,
  IconCloud,
  IconCode,
  IconCopy,
  IconCpu,
  IconDatabase,
  IconExternalLink,
  IconFile,
  IconFileText,
  IconFlame,
  IconFolder,
  IconHeart,
  IconInfoCircle,
  IconKey,
  IconLock,
  IconNote,
  IconRocket,
  IconSearch,
  IconServer,
  IconSettings,
  IconShieldCheck,
  IconSparkles,
  IconStar,
  IconTerminal2,
  IconUser,
  IconWorld,
} from "@tabler/icons-react"

const CURATED_TABLER_ICONS: Record<string, React.ComponentType<any>> = {
  IconAlertCircle,
  IconAlertTriangle,
  IconArrowLeft,
  IconArrowRight,
  IconBell,
  IconBolt,
  IconBook,
  IconBrandDiscord,
  IconBrandGithub,
  IconBulb,
  IconCheck,
  IconChevronDown,
  IconChevronRight,
  IconCloud,
  IconCode,
  IconCopy,
  IconCpu,
  IconDatabase,
  IconExternalLink,
  IconFile,
  IconFileText,
  IconFlame,
  IconFolder,
  IconHeart,
  IconInfoCircle,
  IconKey,
  IconLock,
  IconNote,
  IconRocket,
  IconSearch,
  IconServer,
  IconSettings,
  IconShieldCheck,
  IconSparkles,
  IconStar,
  IconTerminal2,
  IconUser,
  IconWorld,
}

export const TABLER_ICON_MAP = new Map<string, React.ComponentType<any>>()
export const ALL_TABLER_ICON_NAMES: string[] = []

function isValidIconComponent(
  value: unknown
): value is React.ComponentType<any> {
  return (
    typeof value === "function" ||
    (typeof value === "object" && value !== null && "$$typeof" in value)
  )
}

function registerIcon(exportName: string, Component: React.ComponentType<any>) {
  const lowerName = exportName.toLowerCase()
  if (!TABLER_ICON_MAP.has(lowerName)) {
    ALL_TABLER_ICON_NAMES.push(exportName)
  }
  TABLER_ICON_MAP.set(lowerName, Component)
  const stripped = exportName.slice(4).toLowerCase()
  TABLER_ICON_MAP.set(stripped, Component)
}

for (const [exportName, Component] of Object.entries(CURATED_TABLER_ICONS)) {
  registerIcon(exportName, Component)
}

let catalogLoaded = false
let catalogPromise: Promise<void> | null = null
const listeners = new Set<() => void>()

/**
 * Lazily loads the full @tabler/icons-react catalog into a separate async chunk
 * only when needed (e.g. PageBuilder icon picker or un-curated dynamic icon).
 */
export function loadTablerIconCatalog(): Promise<void> {
  if (catalogLoaded) return Promise.resolve()
  if (!catalogPromise) {
    catalogPromise = import("@tabler/icons-react")
      .then((mod) => {
        for (const [exportName, Component] of Object.entries(mod)) {
          if (
            !exportName.startsWith("Icon") ||
            !isValidIconComponent(Component)
          ) {
            continue
          }
          registerIcon(exportName, Component)
        }
        catalogLoaded = true
        for (const fn of listeners) {
          fn()
        }
      })
      .catch(() => {
        catalogPromise = null
      })
  }
  return catalogPromise
}

export function isTablerIconCatalogLoaded(): boolean {
  return catalogLoaded
}

export function useTablerIconCatalogLoaded(enabled = true): boolean {
  const [loaded, setLoaded] = React.useState(catalogLoaded)

  React.useEffect(() => {
    if (!enabled || catalogLoaded) {
      if (catalogLoaded && !loaded) setLoaded(true)
      return
    }
    const onLoaded = () => setLoaded(true)
    listeners.add(onLoaded)
    void loadTablerIconCatalog()
    return () => {
      listeners.delete(onLoaded)
    }
  }, [enabled, loaded])

  return loaded
}

/**
 * Resolves a Tabler icon by variation ("IconSparkles", "Sparkles", "sparkles", "icon-chevron-right").
 */
export function resolveTablerIcon(
  name: string
): React.ComponentType<any> | undefined {
  if (!name) return undefined

  const direct = CURATED_TABLER_ICONS[name]
  if (direct) return direct

  const pascalWithIcon = name.startsWith("Icon")
    ? name
    : `Icon${name.charAt(0).toUpperCase()}${name.slice(1)}`
  if (CURATED_TABLER_ICONS[pascalWithIcon]) {
    return CURATED_TABLER_ICONS[pascalWithIcon]
  }

  const normalized = name.replace(/[-_\s]/g, "").toLowerCase()
  return (
    TABLER_ICON_MAP.get(normalized) || TABLER_ICON_MAP.get(`icon${normalized}`)
  )
}
