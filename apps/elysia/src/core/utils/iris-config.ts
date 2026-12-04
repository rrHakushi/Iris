import fs from "node:fs"
import path from "node:path"

type IrisAppConfig = Record<
  string,
  {
    auth?: {
      register?: {
        allowAccountCreation?: boolean
      }
    }
  }
>

let cachedIrisAppConfig: IrisAppConfig | null = null

function loadIrisAppConfig(forceReload = false): IrisAppConfig {
  if (!forceReload && cachedIrisAppConfig) return cachedIrisAppConfig
  const candidates = [
    path.resolve(process.cwd(), "iris.json"),
    path.resolve(process.cwd(), "../../iris.json"),
    path.resolve(import.meta.dirname, "../../../../../iris.json"),
  ]
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      try {
        cachedIrisAppConfig = JSON.parse(
          fs.readFileSync(candidate, "utf-8")
        ) as IrisAppConfig
        return cachedIrisAppConfig
      } catch {
        cachedIrisAppConfig = {}
        return cachedIrisAppConfig
      }
    }
  }
  cachedIrisAppConfig = {}
  return cachedIrisAppConfig
}

export function isAccountCreationAllowed(): boolean {
  const config = loadIrisAppConfig()
  return config?.eleuthia?.auth?.register?.allowAccountCreation !== false
}
