"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import {
  Badge,
  Button,
  CAROUSEL_ITEM_BASIS_CLASSES,
  cn,
  getComponentEntry,
  Input,
  Textarea,
  type CarouselItemBasis,
} from "@NamelessLiberty/hephaestus"
import {
  IconArrowDown,
  IconArrowUp,
  IconCopy,
  IconPencil,
  IconPlus,
  IconTrash,
} from "@NamelessLiberty/hephaestus/icons"
import { getTextChildren, setTextChildren } from "../ast-utils"
import type { NodePath, ReliquaryNode } from "../types"
import { NodePopoverInspector } from "./node-popover-inspector"
import { useTranslations } from "next-intl"

export interface EditableNodeWrapperProps {
  node: ReliquaryNode
  path: NodePath
  isSelected: boolean
  onSelect: (path: NodePath) => void
  onChangeNode: (path: NodePath, updater: (prev: ReliquaryNode) => ReliquaryNode) => void
  onRequestAdd: (path: NodePath, position: "inside" | "before" | "after") => void
  onMove: (path: NodePath, direction: "up" | "down") => void
  onDuplicate: (path: NodePath) => void
  onDelete: (path: NodePath) => void
  children: React.ReactNode
}

const GRID_COL_SPAN_CLASSES: Record<string | number, string> = {
  1: "col-span-1",
  2: "col-span-2",
  3: "col-span-3",
  4: "col-span-4",
  5: "col-span-5",
  6: "col-span-6",
  7: "col-span-7",
  8: "col-span-8",
  9: "col-span-9",
  10: "col-span-10",
  11: "col-span-11",
  12: "col-span-12",
  full: "col-span-full",
}

const GRID_ROW_SPAN_CLASSES: Record<string | number, string> = {
  1: "row-span-1",
  2: "row-span-2",
  3: "row-span-3",
  4: "row-span-4",
  5: "row-span-5",
  6: "row-span-6",
  full: "row-span-full",
}

const VIEWPORT_PADDING = 8
const TOOLBAR_OFFSET = 6

export function EditableNodeWrapper({
  node,
  path,
  isSelected,
  onSelect,
  onChangeNode,
  onRequestAdd,
  onMove,
  onDuplicate,
  onDelete,
  children,
}: EditableNodeWrapperProps) {
  const t = useTranslations("reliquary.editor")
  const entry = getComponentEntry(node.type)
  const isRoot = path.length === 0
  const acceptsChildren = entry?.acceptsChildren ?? true

  const isMarkdown = node.type === "Markdown"
  const currentText = isMarkdown
    ? (typeof node.props?.content === "string" ? node.props.content : "")
    : getTextChildren(node)
  const supportsInlineText = Boolean(isMarkdown || entry?.textContent || currentText !== "")
  const useMultiline = Boolean(
    isMarkdown ||
      node.type === "Text" ||
      node.type === "AlertBody" ||
      currentText.includes("\n") ||
      currentText.length > 60
  )

  const [isInlineEditing, setIsInlineEditing] = React.useState(false)
  const [inlineDraft, setInlineDraft] = React.useState(currentText)

  React.useEffect(() => {
    if (!isSelected && isInlineEditing) {
      setIsInlineEditing(false)
    }
  }, [isSelected, isInlineEditing])

  const startInlineEdit = React.useCallback(() => {
    if (!supportsInlineText) return
    setInlineDraft(currentText)
    setIsInlineEditing(true)
  }, [currentText, supportsInlineText])

  const commitInlineEdit = React.useCallback(() => {
    setIsInlineEditing(false)
    if (inlineDraft === currentText) return
    onChangeNode(path, (prev) => {
      if (prev.type === "Markdown") {
        return {
          ...prev,
          props: { ...(prev.props ?? {}), content: inlineDraft },
        }
      }
      return setTextChildren(prev, inlineDraft)
    })
  }, [currentText, inlineDraft, onChangeNode, path])

  const cancelInlineEdit = React.useCallback(() => {
    setInlineDraft(currentText)
    setIsInlineEditing(false)
  }, [currentText])

  const wrapperRef = React.useRef<HTMLDivElement>(null)
  const toolbarRef = React.useRef<HTMLDivElement>(null)
  const [coords, setCoords] = React.useState<{
    top: number
    left: number
    theme?: string
  } | null>(null)

  React.useLayoutEffect(() => {
    if (!isSelected) {
      setCoords(null)
      return
    }

    const updatePosition = () => {
      const el = wrapperRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const toolbarRect = toolbarRef.current?.getBoundingClientRect()
      const toolbarHeight = toolbarRect?.height ?? 34
      const toolbarWidth = toolbarRect?.width ?? 220

      let top = rect.top - toolbarHeight - TOOLBAR_OFFSET
      if (top < VIEWPORT_PADDING) {
        top = rect.bottom + TOOLBAR_OFFSET
      }
      top = Math.max(
        VIEWPORT_PADDING,
        Math.min(top, window.innerHeight - toolbarHeight - VIEWPORT_PADDING)
      )

      const left = Math.max(
        VIEWPORT_PADDING,
        Math.min(rect.left, window.innerWidth - toolbarWidth - VIEWPORT_PADDING)
      )

      const theme = el.closest("[data-theme]")?.getAttribute("data-theme") ?? undefined
      setCoords({ top, left, theme })
    }

    updatePosition()

    const observer = new ResizeObserver(updatePosition)
    if (wrapperRef.current) {
      observer.observe(wrapperRef.current)
    }
    window.addEventListener("scroll", updatePosition, true)
    window.addEventListener("resize", updatePosition)

    return () => {
      observer.disconnect()
      window.removeEventListener("scroll", updatePosition, true)
      window.removeEventListener("resize", updatePosition)
    }
  }, [isSelected, node])

  const wrapperLayoutClass = React.useMemo(() => {
    const classes: string[] = []
    if (node.type === "GridItem") {
      const colSpan = node.props?.colSpan
      if ((typeof colSpan === "number" || typeof colSpan === "string") && GRID_COL_SPAN_CLASSES[colSpan]) {
        classes.push(GRID_COL_SPAN_CLASSES[colSpan])
      }
      const rowSpan = node.props?.rowSpan
      if ((typeof rowSpan === "number" || typeof rowSpan === "string") && GRID_ROW_SPAN_CLASSES[rowSpan]) {
        classes.push(GRID_ROW_SPAN_CLASSES[rowSpan])
      }
    } else if (node.type === "CarouselItem") {
      const basis = (typeof node.props?.basis === "string"
        ? node.props.basis
        : "full") as CarouselItemBasis
      classes.push(
        "min-w-0 shrink-0 grow-0",
        CAROUSEL_ITEM_BASIS_CLASSES[basis] ?? "basis-full"
      )
    }
    return classes.join(" ")
  }, [node.props?.basis, node.props?.colSpan, node.props?.rowSpan, node.type])

  return (
    <div
      ref={wrapperRef}
      data-reliquary-node={node.type}
      onClick={(e) => {
        e.stopPropagation()
        onSelect(path)
      }}
      onDoubleClick={(e) => {
        if (!supportsInlineText) return
        e.stopPropagation()
        onSelect(path)
        startInlineEdit()
      }}
      className={cn(
        "relative rounded-(--radius-md) transition-colors",
        wrapperLayoutClass,
        isSelected
          ? "outline-2 outline-offset-2 outline-(--color-primary-vibrant)"
          : "hover:outline-1 hover:outline-dashed hover:outline-(--border)"
      )}
    >
      {isSelected &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={toolbarRef}
            data-theme={coords?.theme}
            onClick={(e) => e.stopPropagation()}
            style={{
              top: coords ? `${coords.top}px` : "-9999px",
              left: coords ? `${coords.left}px` : "-9999px",
            }}
            className="fixed z-[90] flex items-center gap-1 rounded-(--radius-md) border border-(--border) bg-(--surface) px-1.5 py-1 text-(--foreground) shadow-(--shadow-md)"
          >
            <Badge variant="primary" size="xs">
              {node.type}
            </Badge>

            {supportsInlineText && !isInlineEditing && (
              <Button
                type="button"
                size="xs"
                variant="ghost"
                title={t("editTextInlineHint")}
                aria-label={t("editTextInline")}
                onClick={startInlineEdit}
                className="size-6 p-0"
              >
                <IconPencil className="size-3.5" />
              </Button>
            )}

            {acceptsChildren && (
              <Button
                type="button"
                size="xs"
                variant="ghost"
                title={t("addChildInside")}
                aria-label={t("addChildInside")}
                onClick={() => onRequestAdd(path, "inside")}
                className="size-6 p-0"
              >
                <IconPlus className="size-3.5" />
              </Button>
            )}

            {!isRoot && (
              <>
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  title={t("addAbove")}
                  aria-label={t("addAbove")}
                  onClick={() => onRequestAdd(path, "before")}
                  className="px-1.5 text-[11px]"
                >
                  +↑
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  title={t("addBelow")}
                  aria-label={t("addBelow")}
                  onClick={() => onRequestAdd(path, "after")}
                  className="px-1.5 text-[11px]"
                >
                  +↓
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  title={t("moveUp")}
                  aria-label={t("moveUp")}
                  onClick={() => onMove(path, "up")}
                  className="size-6 p-0"
                >
                  <IconArrowUp className="size-3.5" />
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  title={t("moveDown")}
                  aria-label={t("moveDown")}
                  onClick={() => onMove(path, "down")}
                  className="size-6 p-0"
                >
                  <IconArrowDown className="size-3.5" />
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  title={t("duplicate")}
                  aria-label={t("duplicate")}
                  onClick={() => onDuplicate(path)}
                  className="size-6 p-0"
                >
                  <IconCopy className="size-3.5" />
                </Button>
              </>
            )}

            <NodePopoverInspector
              node={node}
              onChangeNode={(updater) => onChangeNode(path, updater)}
            />

            {!isRoot && (
              <Button
                type="button"
                size="xs"
                variant="ghost"
                title={t("delete")}
                aria-label={t("delete")}
                onClick={() => onDelete(path)}
                className="size-6 p-0 text-(--color-negative-vibrant)"
              >
                <IconTrash className="size-3.5" />
              </Button>
            )}
          </div>,
          document.body
        )}

      {isInlineEditing ? (
        <div onClick={(e) => e.stopPropagation()} className="w-full">
          {useMultiline ? (
            <Textarea
              autoFocus
              rows={3}
              value={inlineDraft}
              onChange={(e) => setInlineDraft(e.target.value)}
              onBlur={commitInlineEdit}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.preventDefault()
                  cancelInlineEdit()
                } else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault()
                  commitInlineEdit()
                }
              }}
            />
          ) : (
            <Input
              autoFocus
              size="s"
              value={inlineDraft}
              onChange={(e) => setInlineDraft(e.target.value)}
              onBlur={commitInlineEdit}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.preventDefault()
                  cancelInlineEdit()
                } else if (e.key === "Enter") {
                  e.preventDefault()
                  commitInlineEdit()
                }
              }}
            />
          )}
        </div>
      ) : (
        children
      )}
    </div>
  )
}
