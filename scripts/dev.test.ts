import { describe, expect, test } from "bun:test"
import { buildDevCommandPlan } from "./dev"

describe("buildDevCommandPlan", () => {
  test("groups enabled targets by infisical env and supports boolean shorthand", () => {
    const plan = buildDevCommandPlan(
      {
        dev: {
          apps: {
            elysia: { enabled: true, infisical: "dev" },
            next: { enabled: false, infisical: "dev" },
            lynx: { enabled: true, infisical: "staging" },
            tauri: { enabled: true, infisical: null },
          },
          packages: { shared: true },
          plugins: { "akaromi-ext": false },
        },
      },
      ["--", "--concurrency=4"],
    )

    expect(plan.emptySelection).toBe(false)
    expect(plan.commands).toEqual([
      {
        cmd: "infisical",
        args: ["run", "--env=dev", "--", "turbo", "run", "dev", "--env-mode=loose", "--filter=./apps/elysia", "--concurrency=4"],
        managedEnv: true,
      },
      {
        cmd: "infisical",
        args: ["run", "--env=staging", "--", "turbo", "run", "dev", "--env-mode=loose", "--filter=./apps/lynx", "--concurrency=4"],
        managedEnv: true,
      },
      {
        cmd: "turbo",
        args: ["run", "dev", "--env-mode=loose", "--filter=./apps/tauri", "--filter=./packages/shared", "--concurrency=4"],
        managedEnv: true,
      },
    ])
  })

  test("returns emptySelection when dev config has no enabled targets", () => {
    const plan = buildDevCommandPlan(
      {
        dev: {
          apps: { elysia: { enabled: false, infisical: "dev" } },
          packages: {},
        },
      },
      [],
    )

    expect(plan.emptySelection).toBe(true)
    expect(plan.commands).toEqual([])
  })

  test("respects explicit --filter CLI args over iris.json dev map", () => {
    const plan = buildDevCommandPlan(
      {
        dev: {
          apps: { elysia: { enabled: true, infisical: "dev" } },
        },
      },
      ["--filter=@NamelessLiberty/lynx"],
    )

    expect(plan.emptySelection).toBe(false)
    expect(plan.commands).toEqual([
      {
        cmd: "infisical",
        args: ["run", "--env=dev", "--", "turbo", "run", "dev", "--env-mode=loose", "--filter=@NamelessLiberty/lynx"],
        managedEnv: false,
      },
    ])
  })

  test("falls back to default turbo dev when dev config is absent", () => {
    const plan = buildDevCommandPlan({}, [])

    expect(plan.emptySelection).toBe(false)
    expect(plan.commands).toEqual([
      {
        cmd: "infisical",
        args: ["run", "--env=dev", "--", "turbo", "run", "dev", "--env-mode=loose"],
        managedEnv: false,
      },
    ])
  })
})
