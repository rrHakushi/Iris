import { existsSync, readFileSync } from "node:fs"
import { resolve } from "node:path"

export type DevTargetConfig =
  | boolean
  | {
      enabled: boolean
      infisical?: string | false | null
    }

export interface IrisDevConfig {
  dev?: Record<string, Record<string, DevTargetConfig>>
}

export interface DevSpawnCommand {
  cmd: string
  args: string[]
  managedEnv: boolean
}

export interface DevCommandPlan {
  commands: DevSpawnCommand[]
  emptySelection: boolean
}

function normalizeTargetConfig(value: DevTargetConfig): { enabled: boolean; infisical: string | null } {
  if (typeof value === "boolean") {
    return { enabled: value, infisical: null }
  }
  if (!value || typeof value !== "object") {
    return { enabled: false, infisical: null }
  }
  const infisical =
    typeof value.infisical === "string" && value.infisical.trim().length > 0 ? value.infisical.trim() : null
  return {
    enabled: value.enabled === true,
    infisical,
  }
}

/**
 * Load and parse iris.json from the workspace root.
 */
export function loadIrisConfig(rootDir: string = process.cwd()): IrisDevConfig {
  const configPath = resolve(rootDir, "iris.json")
  if (!existsSync(configPath)) return {}
  return JSON.parse(readFileSync(configPath, "utf-8")) as IrisDevConfig
}

/**
 * Build turbo `dev` spawn commands grouped by `infisical` environment from `iris.json`.
 */
export function buildDevCommandPlan(config: IrisDevConfig, rawArgs: string[]): DevCommandPlan {
  const args = rawArgs[0] === "--" ? rawArgs.slice(1) : rawArgs
  const hasExplicitFilter = args.some((arg) => arg === "--filter" || arg.startsWith("--filter="))

  const devConfig = config.dev
  if (!devConfig || hasExplicitFilter) {
    return {
      commands: [
        {
          cmd: "infisical",
          args: ["run", "--env=dev", "--", "turbo", "run", "dev", "--env-mode=loose", ...args],
          managedEnv: false,
        },
      ],
      emptySelection: false,
    }
  }

  const buckets = new Map<string | null, string[]>()
  for (const [group, entries] of Object.entries(devConfig)) {
    if (!entries || typeof entries !== "object") continue
    for (const [name, rawTarget] of Object.entries(entries)) {
      const target = normalizeTargetConfig(rawTarget)
      if (!target.enabled) continue
      const filter = `--filter=./${group}/${name}`
      const list = buckets.get(target.infisical) ?? []
      list.push(filter)
      buckets.set(target.infisical, list)
    }
  }

  if (buckets.size === 0) {
    return { commands: [], emptySelection: true }
  }

  const commands: DevSpawnCommand[] = []
  for (const [env, filters] of buckets.entries()) {
    if (env !== null) {
      commands.push({
        cmd: "infisical",
        args: ["run", `--env=${env}`, "--", "turbo", "run", "dev", "--env-mode=loose", ...filters, ...args],
        managedEnv: true,
      })
    } else {
      commands.push({
        cmd: "turbo",
        args: ["run", "dev", "--env-mode=loose", ...filters, ...args],
        managedEnv: true,
      })
    }
  }

  return { commands, emptySelection: false }
}

if (import.meta.main) {
  const config = loadIrisConfig()
  const plan = buildDevCommandPlan(config, process.argv.slice(2))

  if (plan.emptySelection) {
    console.log("No dev targets enabled in iris.json.")
    process.exit(0)
  }

  if (plan.commands.length === 1) {
    const command = plan.commands[0]!
    const result = Bun.spawnSync([command.cmd, ...command.args], {
      stdio: ["inherit", "inherit", "inherit"],
      env: {
        ...process.env,
        ...(command.managedEnv ? { IRIS_INFISICAL_MANAGED: "1" } : {}),
      },
    })
    process.exit(result.exitCode ?? 1)
  }

  const children = plan.commands.map((command) =>
    Bun.spawn([command.cmd, ...command.args], {
      stdio: ["inherit", "inherit", "inherit"],
      env: {
        ...process.env,
        ...(command.managedEnv ? { IRIS_INFISICAL_MANAGED: "1" } : {}),
      },
    }),
  )

  const shutdown = () => {
    for (const child of children) child.kill()
  }
  process.on("SIGINT", shutdown)
  process.on("SIGTERM", shutdown)

  const codes = await Promise.all(children.map((child) => child.exited))
  const failed = codes.find((code) => code !== 0)
  process.exit(failed ?? 0)
}
