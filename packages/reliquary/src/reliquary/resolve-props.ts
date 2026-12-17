import * as React from "react"
import type { ReliquaryPropValue, ReliquarySlot } from "./types"

export function isReliquarySlot(val: unknown): val is ReliquarySlot {
  return typeof val === "object" && val !== null && "$slot" in val
}

export function resolveProps(
  rawProps: Record<string, ReliquaryPropValue> | undefined,
  renderSubtree: (node: unknown) => React.ReactNode
): Record<string, unknown> {
  if (!rawProps) return {}
  const resolved: Record<string, unknown> = {}

  for (const [key, value] of Object.entries(rawProps)) {
    if (isReliquarySlot(value)) {
      resolved[key] = renderSubtree(value.$slot)
      continue
    }

    if (Array.isArray(value)) {
      resolved[key] = value.map((item) => {
        if (isReliquarySlot(item)) {
          return renderSubtree(item.$slot)
        }
        return item
      })
      continue
    }

    resolved[key] = value
  }

  return resolved
}
