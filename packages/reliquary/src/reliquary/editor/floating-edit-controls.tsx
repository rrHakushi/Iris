"use client"

import * as React from "react"
import {
  Button,
  Dropdown,
  DropdownContent,
  DropdownItem,
  DropdownLabel,
  DropdownTrigger,
} from "@NamelessLiberty/hephaestus"
import {
  IconArrowBackUp,
  IconArrowForwardUp,
  IconCheck,
  IconCode,
  IconLayoutGrid,
  IconPencil,
  IconTemplate,
  IconX,
} from "@NamelessLiberty/hephaestus/icons"
import { RELIQUARY_TEMPLATES } from "../templates"
import type { ReliquarySchema } from "../types"

export interface FloatingEditControlsProps {
  canEdit: boolean
  showEditButton: boolean
  isEditing: boolean
  isAcquiringEdit: boolean
  isSaving: boolean
  editDisabled: boolean
  editDisabledReason?: string
  canUndo: boolean
  canRedo: boolean
  onEnterEdit: () => void
  onCancelEdit: () => void
  onSaveEdit: () => void
  onUndo: () => void
  onRedo: () => void
  builderWindowOpen: boolean
  onToggleBuilderWindow: () => void
  onOpenJson: () => void
  onApplyTemplate: (schema: ReliquarySchema) => void
}

export function FloatingEditControls({
  canEdit,
  showEditButton,
  isEditing,
  isAcquiringEdit,
  isSaving,
  editDisabled,
  editDisabledReason,
  canUndo,
  canRedo,
  onEnterEdit,
  onCancelEdit,
  onSaveEdit,
  onUndo,
  onRedo,
  builderWindowOpen,
  onToggleBuilderWindow,
  onOpenJson,
  onApplyTemplate,
}: FloatingEditControlsProps) {
  if (!canEdit || !showEditButton) return null

  return (
    <div className="fixed top-4 end-5 z-40 flex items-center gap-2">
      {!isEditing ? (
        <Button
          type="button"
          variant="outline"
          size="s"
          effect="frost"
          disabled={editDisabled || isAcquiringEdit}
          onClick={onEnterEdit}
          aria-label={editDisabled && editDisabledReason ? editDisabledReason : "Edit page"}
          title={editDisabled && editDisabledReason ? editDisabledReason : "Edit page"}
          className="size-9 rounded-full p-0"
        >
          <IconPencil className="size-4" />
        </Button>
      ) : (
        <>
          <Button
            type="button"
            variant="outline"
            size="s"
            effect="frost"
            disabled={!canUndo || isSaving}
            onClick={onUndo}
            aria-label="Undo"
            title="Undo (Ctrl+Z)"
            className="size-9 rounded-full p-0"
          >
            <IconArrowBackUp className="size-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="s"
            effect="frost"
            disabled={!canRedo || isSaving}
            onClick={onRedo}
            aria-label="Redo"
            title="Redo (Ctrl+Shift+Z)"
            className="size-9 rounded-full p-0"
          >
            <IconArrowForwardUp className="size-4" />
          </Button>

          <Dropdown>
            <DropdownTrigger
              type="button"
              variant="outline"
              size="s"
              effect="frost"
              disabled={isSaving}
              aria-label="Templates"
              title="Apply template"
              className="size-9 rounded-full p-0"
            >
              <IconTemplate className="size-4" />
            </DropdownTrigger>
            <DropdownContent align="end">
              <DropdownLabel>Templates</DropdownLabel>
              {RELIQUARY_TEMPLATES.map((tpl) => (
                <DropdownItem
                  key={tpl.id}
                  onClick={() => onApplyTemplate(structuredClone(tpl.schema))}
                >
                  {tpl.name}
                </DropdownItem>
              ))}
            </DropdownContent>
          </Dropdown>

          <Button
            type="button"
            variant={builderWindowOpen ? "primary" : "outline"}
            size="s"
            effect={builderWindowOpen ? "none" : "frost"}
            disabled={isSaving}
            onClick={onToggleBuilderWindow}
            aria-label="Toggle Page Builder Window"
            title="Page Builder Window"
            className="size-9 rounded-full p-0"
          >
            <IconLayoutGrid className="size-4" />
          </Button>

          <Button
            type="button"
            variant="outline"
            size="s"
            effect="frost"
            disabled={isSaving}
            onClick={onOpenJson}
            aria-label="Edit JSON"
            title="Edit JSON"
            className="size-9 rounded-full p-0"
          >
            <IconCode className="size-4" />
          </Button>

          <Button
            type="button"
            variant="outline"
            size="s"
            effect="frost"
            disabled={isSaving}
            onClick={onCancelEdit}
            aria-label="Cancel editing"
            title="Cancel"
            className="size-9 rounded-full p-0"
          >
            <IconX className="size-4" />
          </Button>

          <Button
            type="button"
            variant="primary"
            size="s"
            loading={isSaving}
            onClick={onSaveEdit}
            aria-label="Save page"
            title="Save"
            className="size-9 rounded-full p-0"
          >
            <IconCheck className="size-4" />
          </Button>
        </>
      )}
    </div>
  )
}
