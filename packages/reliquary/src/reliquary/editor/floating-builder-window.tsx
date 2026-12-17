"use client"

import * as React from "react"
import {
  Badge,
  Button,
  cn,
  getComponentEntry,
  ScrollContainer,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@NamelessLiberty/hephaestus"
import {
  IconChevronDown,
  IconChevronRight,
  IconCopy,
  IconLayoutGrid,
  IconMaximize,
  IconMinimize,
  IconPlus,
  IconSettings,
  IconTrash,
  IconX,
} from "@NamelessLiberty/hephaestus/icons"
import { getNodeByPath, getTextChildren } from "../ast-utils"
import type { NodePath, ReliquaryNode } from "../types"
import { NodeInspectorFields } from "./node-popover-inspector"
import { useTranslations } from "next-intl"

export interface FloatingBuilderWindowProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  root: ReliquaryNode
  selectedPath: NodePath | null
  onSelect: (path: NodePath) => void
  onChangeNode: (path: NodePath, updater: (prev: ReliquaryNode) => ReliquaryNode) => void
  onRequestAdd: (path: NodePath, position: "inside" | "before" | "after") => void
  onDuplicate: (path: NodePath) => void
  onDelete: (path: NodePath) => void
  copiedNode: ReliquaryNode | null
  onCopyNode: (node: ReliquaryNode) => void
  onPasteChild: (parentPath: NodePath) => void
}

interface WindowPos {
  x: number
  y: number
}

const STORAGE_KEY = "iris_reliquary_builder_pos_v1"
const WIN_WIDTH = 380
const WIN_HEIGHT = 520

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val))
}

function pathsEqual(a: NodePath | null, b: NodePath): boolean {
  if (!a || a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false
  }
  return true
}

function LayerTreeItem({
  node,
  path,
  depth,
  selectedPath,
  onSelect,
  onRequestAdd,
  onCopyNode,
  onDuplicate,
  onDelete,
}: {
  node: ReliquaryNode
  path: NodePath
  depth: number
  selectedPath: NodePath | null
  onSelect: (path: NodePath) => void
  onRequestAdd: (path: NodePath, position: "inside" | "before" | "after") => void
  onCopyNode: (node: ReliquaryNode) => void
  onDuplicate: (path: NodePath) => void
  onDelete: (path: NodePath) => void
}) {
  const tUi = useTranslations("reliquary.editor")
  const t = useTranslations("reliquary.editor")
  const [expanded, setExpanded] = React.useState(depth < 3)
  const entry = getComponentEntry(node.type)
  const acceptsChildren = entry?.acceptsChildren ?? true
  const childNodes = React.useMemo(
    () =>
      (node.children ?? [])
        .map((child, idx) => ({ child, idx }))
        .filter(
          (item): item is { child: ReliquaryNode; idx: number } =>
            typeof item.child === "object" && item.child !== null
        ),
    [node.children]
  )
  const hasChildren = childNodes.length > 0
  const isSelected = pathsEqual(selectedPath, path)
  const isRoot = path.length === 0
  const previewText = getTextChildren(node).trim()

  return (
    <div>
      <div
        onClick={(e) => {
          e.stopPropagation()
          onSelect(path)
        }}
        style={{ paddingInlineStart: `${depth * 12 + 6}px` }}
        className={cn(
          "group flex cursor-pointer items-center justify-between gap-1 rounded-(--radius-sm) py-1 pe-1.5 text-xs transition-colors",
          isSelected
            ? "bg-(--color-primary-vibrant)/15 text-(--foreground) ring-1 ring-(--color-primary-vibrant)/50"
            : "text-(--color-grey-vibrant) hover:bg-(--accent)/50 hover:text-(--foreground)"
        )}
      >
        <div className="flex min-w-0 flex-1 items-center gap-1">
          {hasChildren ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setExpanded((prev) => !prev)
              }}
              className="flex size-4 shrink-0 items-center justify-center rounded hover:bg-(--accent)"
              aria-label={expanded ? tUi("collapse") : tUi("expand")}
            >
              {expanded ? (
                <IconChevronDown className="size-3" />
              ) : (
                <IconChevronRight className="size-3" />
              )}
            </button>
          ) : (
            <span className="size-4 shrink-0" />
          )}
          <span className="truncate font-medium text-(--foreground)">{node.type}</span>
          {previewText && (
            <span className="truncate text-[11px] text-(--color-grey-vibrant)">
              {previewText}
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
          {acceptsChildren && (
            <button
              type="button"
              title={t("addChildInside")}
              onClick={(e) => {
                e.stopPropagation()
                onRequestAdd(path, "inside")
              }}
              className="flex size-5 items-center justify-center rounded hover:bg-(--accent)"
            >
              <IconPlus className="size-3" />
            </button>
          )}
          <button
            type="button"
            title={t("copyNode")}
            onClick={(e) => {
              e.stopPropagation()
              onCopyNode(node)
            }}
            className="flex size-5 items-center justify-center rounded hover:bg-(--accent)"
          >
            <IconCopy className="size-3" />
          </button>
          {!isRoot && (
            <button
              type="button"
              title={t("deleteNode")}
              onClick={(e) => {
                e.stopPropagation()
                onDelete(path)
              }}
              className="flex size-5 items-center justify-center rounded text-(--color-negative-vibrant) hover:bg-(--accent)"
            >
              <IconTrash className="size-3" />
            </button>
          )}
        </div>
      </div>

      {hasChildren && expanded && (
        <div>
          {childNodes.map(({ child, idx }) => (
            <LayerTreeItem
              key={child.id ?? `${path.join("-")}-${idx}`}
              node={child}
              path={[...path, idx]}
              depth={depth + 1}
              selectedPath={selectedPath}
              onSelect={onSelect}
              onRequestAdd={onRequestAdd}
              onCopyNode={onCopyNode}
              onDuplicate={onDuplicate}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  )
}

/**
 * Draggable floating builder window (similar to IRIS DevTools) providing a Layers tree
 * and live Property Inspector for the selected Reliquary node.
 */
export function FloatingBuilderWindow({
  open,
  onOpenChange,
  root,
  selectedPath,
  onSelect,
  onChangeNode,
  onRequestAdd,
  onDuplicate,
  onDelete,
  copiedNode,
  onCopyNode,
  onPasteChild,
}: FloatingBuilderWindowProps) {
  const tUi = useTranslations("reliquary.editor")
  const t = useTranslations("reliquary.editor")
  const [minimized, setMinimized] = React.useState(false)
  const [activeTab, setActiveTab] = React.useState("inspector")
  const [pos, setPos] = React.useState<WindowPos>({ x: 24, y: 72 })
  const dragRef = React.useRef<{
    startX: number
    startY: number
    origX: number
    origY: number
  } | null>(null)

  React.useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<WindowPos>
        if (typeof parsed.x === "number" && typeof parsed.y === "number") {
          setPos({
            x: clamp(parsed.x, 8, Math.max(8, window.innerWidth - WIN_WIDTH - 8)),
            y: clamp(parsed.y, 8, Math.max(8, window.innerHeight - 80)),
          })
          return
        }
      }
      setPos({
        x: Math.max(16, window.innerWidth - WIN_WIDTH - 24),
        y: 72,
      })
    } catch {
      // Ignore storage errors
    }
  }, [])

  React.useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (!dragRef.current) return
      const nextX = clamp(
        dragRef.current.origX + (e.clientX - dragRef.current.startX),
        8,
        Math.max(8, window.innerWidth - WIN_WIDTH - 8)
      )
      const nextY = clamp(
        dragRef.current.origY + (e.clientY - dragRef.current.startY),
        8,
        Math.max(8, window.innerHeight - 64)
      )
      setPos({ x: nextX, y: nextY })
    }

    const onPointerUp = () => {
      if (!dragRef.current) return
      dragRef.current = null
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(pos))
      } catch {
        // Ignore storage errors
      }
    }

    window.addEventListener("pointermove", onPointerMove)
    window.addEventListener("pointerup", onPointerUp)
    return () => {
      window.removeEventListener("pointermove", onPointerMove)
      window.removeEventListener("pointerup", onPointerUp)
    }
  }, [pos])

  if (!open) return null

  const selectedNode = selectedPath ? getNodeByPath(root, selectedPath) : null
  const selectedEntry = selectedNode ? getComponentEntry(selectedNode.type) : undefined
  const selectedAcceptsChildren = selectedEntry?.acceptsChildren ?? true
  const isRootSelected = selectedPath !== null && selectedPath.length === 0

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      style={{
        left: `${pos.x}px`,
        top: `${pos.y}px`,
        width: `${WIN_WIDTH}px`,
        height: minimized ? "auto" : `${WIN_HEIGHT}px`,
      }}
      className="fixed z-50 flex flex-col overflow-hidden rounded-2xl border border-(--border) bg-(--surface)/95 text-(--foreground) shadow-2xl backdrop-blur-md"
    >
      {/* Draggable Header */}
      <div
        onPointerDown={(e) => {
          if ((e.target as HTMLElement)?.closest("button")) return
          dragRef.current = {
            startX: e.clientX,
            startY: e.clientY,
            origX: pos.x,
            origY: pos.y,
          }
        }}
        className="flex cursor-grab items-center justify-between gap-2 border-b border-(--border) bg-(--surface) px-3 py-2 select-none active:cursor-grabbing"
      >
        <div className="flex items-center gap-2">
          <IconLayoutGrid className="size-4 text-(--color-primary-vibrant)" />
          <span className="text-xs font-semibold tracking-wide">{t("pageBuilder")}</span>
          {selectedNode && (
            <Badge variant="primary" size="xs">
              {selectedNode.type}
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            size="xs"
            variant="ghost"
            onClick={() => setMinimized((m) => !m)}
            aria-label={minimized ? tUi("restoreBuilderWindow") : tUi("minimizeBuilderWindow")}
            className="size-6 p-0"
          >
            {minimized ? (
              <IconMaximize className="size-3.5" />
            ) : (
              <IconMinimize className="size-3.5" />
            )}
          </Button>
          <Button
            type="button"
            size="xs"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            aria-label={t("closeBuilderWindow")}
            className="size-6 p-0"
          >
            <IconX className="size-3.5" />
          </Button>
        </div>
      </div>

      {!minimized && (
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="border-b border-(--border) px-3 py-1.5">
            <TabsList variant="pill" size="s" fullWidth>
              <TabsTrigger value="inspector" startIcon="IconSettings" className="flex-1">
                {tUi("inspector")}
              </TabsTrigger>
              <TabsTrigger value="layers" startIcon="IconLayoutGrid" className="flex-1">
                {tUi("layers")}
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="inspector" className="mt-0 min-h-0 flex-1 overflow-hidden">
            <ScrollContainer className="h-full p-3">
              {!selectedNode || !selectedPath ? (
                <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-xs text-(--color-grey-vibrant)">
                  <IconSettings className="size-6 opacity-50" />
                  <p>{t("selectComponentHint")}</p>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {selectedAcceptsChildren && (
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        startIcon="IconPlus"
                        onClick={() => onRequestAdd(selectedPath, "inside")}
                      >
                        {tUi("addChild")}
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      startIcon="IconCopy"
                      onClick={() => onCopyNode(selectedNode)}
                    >
                      {tUi("copy")}
                    </Button>
                    {selectedAcceptsChildren && copiedNode && (
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        onClick={() => onPasteChild(selectedPath)}
                      >
                        Paste ({copiedNode.type})
                      </Button>
                    )}
                    {!isRootSelected && (
                      <>
                        <Button
                          type="button"
                          size="xs"
                          variant="outline"
                          onClick={() => onDuplicate(selectedPath)}
                        >
                          {tUi("duplicate")}
                        </Button>
                        <Button
                          type="button"
                          size="xs"
                          variant="ghost"
                          startIcon="IconTrash"
                          onClick={() => onDelete(selectedPath)}
                          className="text-(--color-negative-vibrant)"
                        >
                          {tUi("delete")}
                        </Button>
                      </>
                    )}
                  </div>

                  <NodeInspectorFields
                    node={selectedNode}
                    onChangeNode={(updater) => onChangeNode(selectedPath, updater)}
                  />
                </div>
              )}
            </ScrollContainer>
          </TabsContent>

          <TabsContent value="layers" className="mt-0 min-h-0 flex-1 overflow-hidden">
            <ScrollContainer className="h-full p-2">
              <LayerTreeItem
                node={root}
                path={[]}
                depth={0}
                selectedPath={selectedPath}
                onSelect={onSelect}
                onRequestAdd={onRequestAdd}
                onCopyNode={onCopyNode}
                onDuplicate={onDuplicate}
                onDelete={onDelete}
              />
            </ScrollContainer>
          </TabsContent>
        </Tabs>
      )}
    </div>
  )
}
