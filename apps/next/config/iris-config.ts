import fs from "node:fs"
import path from "node:path"
import bundledConfig from "../../../iris.json"

type IrisConfig = Record<string, any>

let cachedConfig: IrisConfig | null = null

function readLiveIrisConfig(): IrisConfig {
  if (cachedConfig) return cachedConfig
  const candidates = [
    path.resolve(process.cwd(), "iris.json"),
    path.resolve(process.cwd(), "../../iris.json"),
  ]
  for (const candidate of candidates) {
    if (fs.existsSync(/*turbopackIgnore: true*/ candidate)) {
      try {
        cachedConfig = JSON.parse(
          fs.readFileSync(/*turbopackIgnore: true*/ candidate, "utf8")
        ) as IrisConfig
        return cachedConfig
      } catch {
        // Fall through to bundled config
      }
    }
  }
  cachedConfig = bundledConfig as IrisConfig
  return cachedConfig
}

export function isAccountCreationAllowed(): boolean {
  const config = readLiveIrisConfig()
  return config?.eleuthia?.auth?.register?.allowAccountCreation !== false
}
