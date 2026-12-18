import enLocale from "../../../../apps/next/locales/en.json"

function resolveNamespace(ns?: string): Record<string, unknown> {
  if (!ns) return enLocale as unknown as Record<string, unknown>
  return ns.split(".").reduce<Record<string, unknown>>(
    (acc, part) => {
      const next = acc?.[part]
      return next && typeof next === "object" ? (next as Record<string, unknown>) : {}
    },
    enLocale as unknown as Record<string, unknown>
  )
}

export function useTranslations(namespace?: string) {
  const dict = resolveNamespace(namespace)
  return (key: string, params?: Record<string, string | number>) => {
    const raw = dict[key]
    let msg = typeof raw === "string" ? raw : key
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        msg = msg.replace(new RegExp(`\\{${k}\\}`, "g"), String(v))
      }
    }
    return msg
  }
}
