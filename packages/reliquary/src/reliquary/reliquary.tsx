"use client"

import * as React from "react"
import {
  Alert,
  AlertBody,
  AlertHeader,
  getComponentEntry,
  resolveHephaestusComponent,
  Spinner,
} from "@NamelessLiberty/hephaestus"
import {
  createNodeFromRegistry,
  deleteNodeByPath,
  duplicateNodeByPath,
  getNodeByPath,
  insertChildNode,
  insertNodeAdjacent,
  moveNodeByPath,
  updateNodeByPath,
  validateReliquarySchema,
} from "./ast-utils"
import { ComponentPickerDialog } from "./editor/component-picker-dialog"
import { EditableNodeWrapper } from "./editor/editable-node-wrapper"
import { FloatingBuilderWindow } from "./editor/floating-builder-window"
import { FloatingEditControls } from "./editor/floating-edit-controls"
import { JsonEditorDialog } from "./editor/json-editor-dialog"
import { ReliquaryErrorBoundary } from "./error-boundary"
import { resolveProps } from "./resolve-props"
import { RELIQUARY_TEMPLATES } from "./templates"
import type { NodePath, ReliquaryChild, ReliquaryNode, ReliquarySchema } from "./types"
import { useTranslations } from "next-intl"

export interface ReliquaryProps {
  /** Reliquary v1 JSON schema object or stringified JSON */
  schema?: ReliquarySchema | string
  /** Optional class name on the root wrapper */
  className?: string
  /** Whether the current user is allowed to edit this page (default: false) */
  canEdit?: boolean
  /** Whether to show the floating top-right edit button when authorized (default: true) */
  showEditButton?: boolean
  /** Custom handler when Edit button is clicked (bypasses built-in in-page editor) */
  onEdit?: () => void
  /** Optional async guard awaited before entering edit mode */
  beforeEdit?: () => Promise<boolean> | boolean
  /** Callback when schema is saved; returning false keeps edit mode open */
  onSaveSchema?: (updatedSchema: ReliquarySchema) => void | boolean | Promise<void | boolean>
  /** Callback invoked when exiting edit mode without saving */
  onCancelEdit?: () => void
  /** Disables the floating edit button (e.g. locked by another user) */
  editDisabled?: boolean
  /** Tooltip/aria-label shown when edit button is disabled */
  editDisabledReason?: string
}

const FALLBACK_SCHEMA: ReliquarySchema = RELIQUARY_TEMPLATES[0]!.schema

function pathsEqual(a: NodePath | null, b: NodePath): boolean {
  if (!a || a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false
  }
  return true
}

function parseSchemaInput(rawSchema?: ReliquarySchema | string): {
  schema: ReliquarySchema
  error: string | null
} {
  if (rawSchema === undefined) {
    return { schema: FALLBACK_SCHEMA, error: null }
  }
  let parsed: unknown = rawSchema
  if (typeof rawSchema === "string") {
    try {
      parsed = JSON.parse(rawSchema)
    } catch (err) {
      return {
        schema: FALLBACK_SCHEMA,
        error: err instanceof Error ? err.message : "Invalid JSON syntax.",
      }
    }
  }
  const validation = validateReliquarySchema(parsed)
  if (!validation.ok) {
    return { schema: FALLBACK_SCHEMA, error: validation.error }
  }
  return { schema: validation.schema, error: null }
}

export function Reliquary({
  schema: rawSchema,
  className,
  canEdit = false,
  showEditButton = true,
  onEdit,
  beforeEdit,
  onSaveSchema,
  onCancelEdit,
  editDisabled = false,
  editDisabledReason,
}: ReliquaryProps) {
  const t = useTranslations("reliquary.editor")
  const parsed = React.useMemo(() => parseSchemaInput(rawSchema), [rawSchema])

  const [activeSchema, setActiveSchema] = React.useState<ReliquarySchema>(parsed.schema)
  const [draftSchema, setDraftSchema] = React.useState<ReliquarySchema>(parsed.schema)
  const [past, setPast] = React.useState<ReliquarySchema[]>([])
  const [future, setFuture] = React.useState<ReliquarySchema[]>([])

  const [isEditing, setIsEditing] = React.useState(false)
  const [isAcquiringEdit, setIsAcquiringEdit] = React.useState(false)
  const [isSaving, setIsSaving] = React.useState(false)
  const [selectedPath, setSelectedPath] = React.useState<NodePath | null>(null)
  const [pickerTarget, setPickerTarget] = React.useState<{
    path: NodePath
    position: "inside" | "before" | "after"
  } | null>(null)
  const [jsonDialogOpen, setJsonDialogOpen] = React.useState(false)
  const [builderWindowOpen, setBuilderWindowOpen] = React.useState(true)
  const [copiedNode, setCopiedNode] = React.useState<ReliquaryNode | null>(null)

  const isEditingRef = React.useRef(isEditing)
  isEditingRef.current = isEditing

  React.useEffect(() => {
    if (!isEditingRef.current) {
      setActiveSchema(parsed.schema)
      setDraftSchema(parsed.schema)
    }
  }, [parsed.schema])

  const commitDraft = React.useCallback((next: ReliquarySchema) => {
    setDraftSchema((prev) => {
      setPast((p) => [...p.slice(-49), prev])
      setFuture([])
      return next
    })
  }, [])

  const handleUndo = React.useCallback(() => {
    setPast((prevPast) => {
      if (prevPast.length === 0) return prevPast
      const previous = prevPast[prevPast.length - 1]!
      setDraftSchema((current) => {
        setFuture((f) => [current, ...f])
        return previous
      })
      return prevPast.slice(0, -1)
    })
  }, [])

  const handleRedo = React.useCallback(() => {
    setFuture((prevFuture) => {
      if (prevFuture.length === 0) return prevFuture
      const [next, ...rest] = prevFuture
      if (!next) return prevFuture
      setDraftSchema((current) => {
        setPast((p) => [...p.slice(-49), current])
        return next
      })
      return rest
    })
  }, [])

  React.useEffect(() => {
    if (!isEditing) return
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const tag = target?.tagName?.toLowerCase()
      const isInput = tag === "input" || tag === "textarea" || target?.isContentEditable
      if (isInput) return

      const key = e.key.toLowerCase()
      if ((e.ctrlKey || e.metaKey) && key === "z") {
        e.preventDefault()
        if (e.shiftKey) {
          handleRedo()
        } else {
          handleUndo()
        }
      } else if ((e.ctrlKey || e.metaKey) && key === "c" && selectedPath) {
        if (window.getSelection()?.toString()) return
        const selected = getNodeByPath(draftSchema.root, selectedPath)
        if (selected) {
          e.preventDefault()
          setCopiedNode(structuredClone(selected))
        }
      } else if ((e.ctrlKey || e.metaKey) && key === "v" && selectedPath && copiedNode) {
        e.preventDefault()
        const selected = getNodeByPath(draftSchema.root, selectedPath)
        const acceptsChildren = selected
          ? (getComponentEntry(selected.type)?.acceptsChildren ?? true)
          : false
        const targetPath = acceptsChildren
          ? selectedPath
          : selectedPath.length > 0
            ? selectedPath.slice(0, -1)
            : null
        if (targetPath) {
          commitDraft({
            ...draftSchema,
            root: insertChildNode(draftSchema.root, targetPath, structuredClone(copiedNode)),
          })
        }
      } else if ((e.key === "Delete" || e.key === "Backspace") && selectedPath && selectedPath.length > 0) {
        e.preventDefault()
        commitDraft({
          ...draftSchema,
          root: deleteNodeByPath(draftSchema.root, selectedPath),
        })
        setSelectedPath(selectedPath.slice(0, -1))
      } else if (e.key === "Escape") {
        setSelectedPath(null)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [commitDraft, copiedNode, draftSchema, handleRedo, handleUndo, isEditing, selectedPath])

  const handleEnterEdit = async () => {
    if (onEdit) {
      onEdit()
      return
    }
    if (beforeEdit) {
      setIsAcquiringEdit(true)
      try {
        const allowed = await beforeEdit()
        if (!allowed) return
      } finally {
        setIsAcquiringEdit(false)
      }
    }
    setDraftSchema(structuredClone(activeSchema))
    setPast([])
    setFuture([])
    setSelectedPath([])
    setIsEditing(true)
  }

  const handleCancelEdit = () => {
    setIsEditing(false)
    setSelectedPath(null)
    setPast([])
    setFuture([])
    onCancelEdit?.()
  }

  const handleSaveEdit = async () => {
    if (onSaveSchema) {
      setIsSaving(true)
      try {
        const res = await onSaveSchema(draftSchema)
        if (res === false) return
      } catch (err) {
        console.error("[Reliquary] Failed to save schema:", err)
        return
      } finally {
        setIsSaving(false)
      }
    }
    setActiveSchema(draftSchema)
    setIsEditing(false)
    setSelectedPath(null)
    setPast([])
    setFuture([])
  }

  const handleChangeNode = React.useCallback(
    (path: NodePath, updater: (prev: ReliquaryNode) => ReliquaryNode) => {
      commitDraft({
        ...draftSchema,
        root: updateNodeByPath(draftSchema.root, path, updater),
      })
    },
    [commitDraft, draftSchema]
  )

  const handleMoveNode = React.useCallback(
    (path: NodePath, direction: "up" | "down") => {
      const { root, nextPath } = moveNodeByPath(draftSchema.root, path, direction)
      commitDraft({ ...draftSchema, root })
      setSelectedPath(nextPath)
    },
    [commitDraft, draftSchema]
  )

  const handleDuplicateNode = React.useCallback(
    (path: NodePath) => {
      commitDraft({
        ...draftSchema,
        root: duplicateNodeByPath(draftSchema.root, path),
      })
    },
    [commitDraft, draftSchema]
  )

  const handleDeleteNode = React.useCallback(
    (path: NodePath) => {
      commitDraft({
        ...draftSchema,
        root: deleteNodeByPath(draftSchema.root, path),
      })
      setSelectedPath(path.slice(0, -1))
    },
    [commitDraft, draftSchema]
  )

  const handleSelectPickerComponent = (type: string) => {
    if (!pickerTarget) return
    const newNode = createNodeFromRegistry(type)
    const { path, position } = pickerTarget
    const nextRoot =
      position === "inside"
        ? insertChildNode(draftSchema.root, path, newNode)
        : insertNodeAdjacent(draftSchema.root, path, newNode, position)
    commitDraft({ ...draftSchema, root: nextRoot })
    setPickerTarget(null)
  }

  const handleCopyNode = React.useCallback((node: ReliquaryNode) => {
    setCopiedNode(structuredClone(node))
  }, [])

  const handlePasteChild = React.useCallback(
    (parentPath: NodePath) => {
      if (!copiedNode) return
      const cloned = structuredClone(copiedNode)
      commitDraft({
        ...draftSchema,
        root: insertChildNode(draftSchema.root, parentPath, cloned),
      })
    },
    [commitDraft, copiedNode, draftSchema]
  )

  const renderNode = React.useCallback(
    (
      node: ReliquaryChild | null | undefined,
      path: NodePath,
      key?: string | number
    ): React.ReactNode => {
      if (node == null) return null
      if (typeof node === "string" || typeof node === "number") {
        return node
      }

      const Component = resolveHephaestusComponent(node.type)
      if (!Component) {
        const unknownEl = (
          <Alert key={node.id ?? key} priority="medium">
            <AlertHeader>Unknown component: {node.type}</AlertHeader>
            <AlertBody>
              This component is not registered in @NamelessLiberty/hephaestus.
            </AlertBody>
          </Alert>
        )
        return isEditing ? (
          <EditableNodeWrapper
            key={node.id ?? key}
            node={node}
            path={path}
            isSelected={pathsEqual(selectedPath, path)}
            onSelect={setSelectedPath}
            onChangeNode={handleChangeNode}
            onRequestAdd={(p, pos) => setPickerTarget({ path: p, position: pos })}
            onMove={handleMoveNode}
            onDuplicate={handleDuplicateNode}
            onDelete={handleDeleteNode}
          >
            {unknownEl}
          </EditableNodeWrapper>
        ) : (
          unknownEl
        )
      }

      const resolvedProps = resolveProps(node.props, (slotVal) => {
        if (Array.isArray(slotVal)) {
          return slotVal.map((item, idx) => renderNode(item, path, `slot-${idx}`))
        }
        return renderNode(slotVal as ReliquaryChild, path, "slot")
      })

      const renderedChildren =
        node.children && node.children.length > 0
          ? node.children.map((child, idx) =>
              renderNode(child, [...path, idx], typeof child === "object" && child !== null ? child.id ?? idx : idx)
            )
          : undefined

      const element =
        renderedChildren !== undefined ? (
          <Component key={node.id ?? key} {...resolvedProps}>
            {renderedChildren}
          </Component>
        ) : (
          <Component key={node.id ?? key} {...resolvedProps} />
        )

      if (!isEditing) {
        return element
      }

      return (
        <EditableNodeWrapper
          key={node.id ?? key}
          node={node}
          path={path}
          isSelected={pathsEqual(selectedPath, path)}
          onSelect={setSelectedPath}
          onChangeNode={handleChangeNode}
          onRequestAdd={(p, pos) => setPickerTarget({ path: p, position: pos })}
          onMove={handleMoveNode}
          onDuplicate={handleDuplicateNode}
          onDelete={handleDeleteNode}
        >
          {element}
        </EditableNodeWrapper>
      )
    },
    [
      handleChangeNode,
      handleDeleteNode,
      handleDuplicateNode,
      handleMoveNode,
      isEditing,
      selectedPath,
    ]
  )

  const displayedSchema = isEditing ? draftSchema : activeSchema

  const resetKey = React.useMemo(() => {
    try {
      return JSON.stringify(displayedSchema)
    } catch {
      return undefined
    }
  }, [displayedSchema])

  if (parsed.error && !isEditing) {
    return (
      <div className={className}>
        <FloatingEditControls
          canEdit={canEdit}
          showEditButton={showEditButton}
          isEditing={isEditing}
          isAcquiringEdit={isAcquiringEdit}
          isSaving={isSaving}
          editDisabled={editDisabled}
          editDisabledReason={editDisabledReason}
          canUndo={false}
          canRedo={false}
          onEnterEdit={() => void handleEnterEdit()}
          onCancelEdit={handleCancelEdit}
          onSaveEdit={() => void handleSaveEdit()}
          onUndo={handleUndo}
          onRedo={handleRedo}
          builderWindowOpen={builderWindowOpen}
          onToggleBuilderWindow={() => setBuilderWindowOpen((v) => !v)}
          onOpenJson={() => setJsonDialogOpen(true)}
          onApplyTemplate={(tpl) => commitDraft(tpl)}
        />
        <Alert priority="high">
          <AlertHeader>{t("invalidReliquarySchema")}</AlertHeader>
          <AlertBody>{parsed.error}</AlertBody>
        </Alert>
      </div>
    )
  }

  return (
    <ReliquaryErrorBoundary
      fallbackNodeName={displayedSchema.root.type}
      resetKey={resetKey}
    >
      <div
        className={className}
        onClick={isEditing ? () => setSelectedPath(null) : undefined}
      >
        <FloatingEditControls
          canEdit={canEdit}
          showEditButton={showEditButton}
          isEditing={isEditing}
          isAcquiringEdit={isAcquiringEdit}
          isSaving={isSaving}
          editDisabled={editDisabled}
          editDisabledReason={editDisabledReason}
          canUndo={past.length > 0}
          canRedo={future.length > 0}
          onEnterEdit={() => void handleEnterEdit()}
          onCancelEdit={handleCancelEdit}
          onSaveEdit={() => void handleSaveEdit()}
          onUndo={handleUndo}
          onRedo={handleRedo}
          builderWindowOpen={builderWindowOpen}
          onToggleBuilderWindow={() => setBuilderWindowOpen((v) => !v)}
          onOpenJson={() => setJsonDialogOpen(true)}
          onApplyTemplate={(tpl) => commitDraft(tpl)}
        />

        <React.Suspense fallback={<Spinner />}>
          {renderNode(displayedSchema.root, [])}
        </React.Suspense>

        {isEditing && (
          <>
            <FloatingBuilderWindow
              open={builderWindowOpen}
              onOpenChange={setBuilderWindowOpen}
              root={draftSchema.root}
              selectedPath={selectedPath}
              onSelect={setSelectedPath}
              onChangeNode={handleChangeNode}
              onRequestAdd={(p, pos) => setPickerTarget({ path: p, position: pos })}
              onDuplicate={handleDuplicateNode}
              onDelete={handleDeleteNode}
              copiedNode={copiedNode}
              onCopyNode={handleCopyNode}
              onPasteChild={handlePasteChild}
            />
            <ComponentPickerDialog
              open={pickerTarget !== null}
              onOpenChange={(open) => {
                if (!open) setPickerTarget(null)
              }}
              onSelect={handleSelectPickerComponent}
            />
            <JsonEditorDialog
              open={jsonDialogOpen}
              onOpenChange={setJsonDialogOpen}
              schema={draftSchema}
              onApply={(next) => commitDraft(next)}
            />
          </>
        )}
      </div>
    </ReliquaryErrorBoundary>
  )
}
