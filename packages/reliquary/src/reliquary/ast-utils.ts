import {
  getComponentEntry,
  type ComponentRegistryDefaultChild,
} from "@NamelessLiberty/hephaestus"
import type { NodePath, ReliquaryChild, ReliquaryNode, ReliquaryPropValue, ReliquarySchema } from "./types"

function cloneDefaultChild(child: string | ComponentRegistryDefaultChild): ReliquaryChild {
  if (typeof child === "string") return child
  return {
    type: child.type,
    ...(child.props ? { props: structuredClone(child.props) as Record<string, ReliquaryPropValue> } : {}),
    ...(child.children ? { children: child.children.map(cloneDefaultChild) } : {}),
  }
}

export function createNodeFromRegistry(type: string): ReliquaryNode {
  const entry = getComponentEntry(type)
  return {
    type,
    ...(entry?.defaultProps
      ? { props: structuredClone(entry.defaultProps) as Record<string, ReliquaryPropValue> }
      : {}),
    ...(entry?.defaultChildren
      ? { children: entry.defaultChildren.map(cloneDefaultChild) }
      : {}),
  }
}

export function getNodeByPath(root: ReliquaryNode, path: NodePath): ReliquaryNode | null {
  let current: ReliquaryNode = root
  for (const idx of path) {
    if (!current.children || idx < 0 || idx >= current.children.length) {
      return null
    }
    const child = current.children[idx]
    if (!child || typeof child === "string" || typeof child === "number") {
      return null
    }
    current = child
  }
  return current
}

export function updateNodeByPath(
  root: ReliquaryNode,
  path: NodePath,
  updater: (node: ReliquaryNode) => ReliquaryNode
): ReliquaryNode {
  if (path.length === 0) {
    return updater(root)
  }

  const [head, ...tail] = path
  if (head === undefined || !root.children || head < 0 || head >= root.children.length) {
    return root
  }

  const targetChild = root.children[head]
  if (!targetChild || typeof targetChild === "string" || typeof targetChild === "number") {
    return root
  }

  const nextChildren = [...root.children]
  nextChildren[head] = updateNodeByPath(targetChild, tail, updater)
  return { ...root, children: nextChildren }
}

export function insertChildNode(
  root: ReliquaryNode,
  parentPath: NodePath,
  node: ReliquaryNode,
  index?: number
): ReliquaryNode {
  return updateNodeByPath(root, parentPath, (parent) => {
    const existing = parent.children ? [...parent.children] : []
    const insertAt = index !== undefined ? Math.max(0, Math.min(index, existing.length)) : existing.length
    existing.splice(insertAt, 0, node)
    return { ...parent, children: existing }
  })
}

export function insertNodeAdjacent(
  root: ReliquaryNode,
  targetPath: NodePath,
  node: ReliquaryNode,
  position: "before" | "after"
): ReliquaryNode {
  if (targetPath.length === 0) return root
  const parentPath = targetPath.slice(0, -1)
  const targetIdx = targetPath[targetPath.length - 1]!
  const insertAt = position === "before" ? targetIdx : targetIdx + 1
  return insertChildNode(root, parentPath, node, insertAt)
}

export function moveNodeByPath(
  root: ReliquaryNode,
  path: NodePath,
  direction: "up" | "down"
): { root: ReliquaryNode; nextPath: NodePath } {
  if (path.length === 0) return { root, nextPath: path }
  const parentPath = path.slice(0, -1)
  const idx = path[path.length - 1]!
  const delta = direction === "up" ? -1 : 1
  const targetIdx = idx + delta

  const parent = getNodeByPath(root, parentPath)
  if (!parent?.children || targetIdx < 0 || targetIdx >= parent.children.length) {
    return { root, nextPath: path }
  }

  const nextRoot = updateNodeByPath(root, parentPath, (p) => {
    const children = [...(p.children ?? [])]
    const [moved] = children.splice(idx, 1)
    if (moved !== undefined) {
      children.splice(targetIdx, 0, moved)
    }
    return { ...p, children }
  })

  return { root: nextRoot, nextPath: [...parentPath, targetIdx] }
}

export function duplicateNodeByPath(root: ReliquaryNode, path: NodePath): ReliquaryNode {
  if (path.length === 0) return root
  const target = getNodeByPath(root, path)
  if (!target) return root
  return insertNodeAdjacent(root, path, structuredClone(target), "after")
}

export function deleteNodeByPath(root: ReliquaryNode, path: NodePath): ReliquaryNode {
  if (path.length === 0) return root
  const parentPath = path.slice(0, -1)
  const idx = path[path.length - 1]!
  return updateNodeByPath(root, parentPath, (parent) => {
    if (!parent.children) return parent
    const nextChildren = parent.children.filter((_, i) => i !== idx)
    return { ...parent, children: nextChildren }
  })
}

export function getTextChildren(node: ReliquaryNode): string {
  if (!node.children) return ""
  const textParts = node.children.filter((c): c is string | number => typeof c === "string" || typeof c === "number")
  return textParts.map(String).join("")
}

export function setTextChildren(node: ReliquaryNode, text: string): ReliquaryNode {
  const nonTextChildren = (node.children ?? []).filter(
    (c): c is ReliquaryNode => typeof c === "object" && c !== null
  )
  const nextChildren: ReliquaryChild[] = text !== "" ? [text, ...nonTextChildren] : nonTextChildren
  return { ...node, children: nextChildren }
}

function isValidNode(node: unknown): node is ReliquaryNode {
  if (typeof node !== "object" || node === null || Array.isArray(node)) return false
  const candidate = node as Record<string, unknown>
  if (typeof candidate.type !== "string" || candidate.type.trim() === "") return false
  if (candidate.children !== undefined) {
    if (!Array.isArray(candidate.children)) return false
    for (const child of candidate.children) {
      if (typeof child !== "string" && typeof child !== "number" && !isValidNode(child)) {
        return false
      }
    }
  }
  return true
}

export function validateReliquarySchema(
  value: unknown
): { ok: true; schema: ReliquarySchema } | { ok: false; error: string } {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return { ok: false, error: "Schema must be a JSON object." }
  }
  const obj = value as Record<string, unknown>
  if (obj.version !== 1) {
    return { ok: false, error: "Schema version must be 1." }
  }
  if (!isValidNode(obj.root)) {
    return { ok: false, error: "Schema root must be a valid ReliquaryNode with a component type." }
  }
  return { ok: true, schema: value as ReliquarySchema }
}
