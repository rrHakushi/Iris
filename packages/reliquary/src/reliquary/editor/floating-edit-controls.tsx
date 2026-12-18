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
import { useTranslations } from "next-intl"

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
  const t = useTranslations("reliquary.editor")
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
            aria-label={t("undo")}
            title={t("undoShortcut")}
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
            aria-label={t("redo")}
            title={t("redoShortcut")}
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
              aria-label={t("templates")}
              title={t("applyTemplate")}
              className="size-9 rounded-full p-0"
            >
              <IconTemplate className="size-4" />
            </DropdownTrigger>
            <DropdownContent align="end">
              <DropdownLabel>{t("templates")}</DropdownLabel>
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
            aria-label={t("togglePageBuilder")}
            title={t("pageBuilderWindow")}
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
            aria-label={t("editJson")}
            title={t("editJson")}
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
            aria-label={t("cancelEditing")}
            title={t("cancel")}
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
            aria-label={t("savePage")}
            title={t("save")}
            className="size-9 rounded-full p-0"
          >
            <IconCheck className="size-4" />
          </Button>
        </>
      )}
    </div>
  )
}
