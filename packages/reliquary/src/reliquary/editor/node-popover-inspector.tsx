"use client"

import * as React from "react"
import {
  Badge,
  Button,
  ColorSelector,
  getComponentEntry,
  IconSelector,
  Input,
  Label,
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
  Switch,
  Textarea,
  type ComponentPropSchema,
} from "@NamelessLiberty/hephaestus"
import { IconSettings, IconX } from "@NamelessLiberty/hephaestus/icons"
import { createNodeFromRegistry, getTextChildren, setTextChildren } from "../ast-utils"
import { isReliquarySlot } from "../resolve-props"
import type { ReliquaryNode, ReliquaryPropValue } from "../types"
import { ComponentPickerDialog } from "./component-picker-dialog"
import { useTranslations } from "next-intl"

export interface NodePopoverInspectorProps {
  node: ReliquaryNode
  onChangeNode: (updater: (prev: ReliquaryNode) => ReliquaryNode) => void
}

function SlotPropControl({
  propSchema,
  value,
  onChange,
}: {
  propSchema: ComponentPropSchema
  value: ReliquaryPropValue
  onChange: (next: ReliquaryPropValue) => void
}) {
  const t = useTranslations("reliquary.editor")
  const [slotPickerOpen, setSlotPickerOpen] = React.useState(false)
  const [editingSlot, setEditingSlot] = React.useState(false)
  const slotNode = isReliquarySlot(value)
    ? Array.isArray(value.$slot)
      ? value.$slot[0]
      : value.$slot
    : null

  return (
    <div className="flex flex-col gap-1.5">
      <Label size="s">{propSchema.label}</Label>
      <div className="flex items-center gap-1.5">
        <Button
          type="button"
          size="xs"
          variant="outline"
          onClick={() => setSlotPickerOpen(true)}
          className="flex-1 justify-start"
        >
          {slotNode ? slotNode.type : "Choose component..."}
        </Button>
        {slotNode && typeof slotNode === "object" && (
          <Button
            type="button"
            size="xs"
            variant={editingSlot ? "primary" : "ghost"}
            onClick={() => setEditingSlot((v) => !v)}
            aria-label={t("editSlotProperties")}
            title={t("editSlotProperties")}
          >
            <IconSettings className="size-3.5" />
          </Button>
        )}
        {slotNode && (
          <Button
            type="button"
            size="xs"
            variant="ghost"
            onClick={() => {
              setEditingSlot(false)
              onChange(undefined)
            }}
            aria-label={t("clearSlot")}
          >
            <IconX className="size-3.5" />
          </Button>
        )}
      </div>
      {editingSlot && slotNode && typeof slotNode === "object" && (
        <div className="rounded-(--radius-md) border border-(--border) bg-(--surface)/50 p-2.5">
          <NodeInspectorFields
            node={slotNode}
            onChangeNode={(updater) => onChange({ $slot: updater(slotNode) })}
          />
        </div>
      )}
      <ComponentPickerDialog
        open={slotPickerOpen}
        onOpenChange={setSlotPickerOpen}
        title={`Select ${propSchema.label}`}
        onSelect={(type) => {
          onChange({ $slot: createNodeFromRegistry(type) })
          setEditingSlot(true)
        }}
      />
    </div>
  )
}

function PropControl({
  propSchema,
  value,
  onChange,
}: {
  propSchema: ComponentPropSchema
  value: ReliquaryPropValue
  onChange: (next: ReliquaryPropValue) => void
}) {
  const t = useTranslations("reliquary.editor")
  const [jsonText, setJsonText] = React.useState(() =>
    value !== undefined ? JSON.stringify(value, null, 2) : ""
  )
  const [jsonError, setJsonError] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (propSchema.kind === "json") {
      setJsonText(value !== undefined ? JSON.stringify(value, null, 2) : "")
      setJsonError(null)
    }
  }, [propSchema.kind, value])

  switch (propSchema.kind) {
    case "boolean": {
      const checked = typeof value === "boolean" ? value : Boolean(propSchema.defaultValue)
      return (
        <div className="flex items-center justify-between gap-2">
          <Label size="s">{propSchema.label}</Label>
          <Switch size="s" checked={checked} onCheckedChange={(c) => onChange(c)} />
        </div>
      )
    }

    case "enum": {
      const options = propSchema.options ?? []
      const hasNumericOptions = options.some((o) => typeof o === "number")
      const currentValue = value !== undefined ? String(value) : propSchema.defaultValue !== undefined ? String(propSchema.defaultValue) : ""
      return (
        <div className="flex flex-col gap-1">
          <Label size="s">{propSchema.label}</Label>
          <Select
            value={currentValue}
            onValueChange={(next) => {
              if (hasNumericOptions) {
                const parsed = Number(next)
                onChange(Number.isNaN(parsed) ? next : parsed)
              } else {
                onChange(next)
              }
            }}
          >
            <SelectTrigger size="s">
              <SelectValue placeholder={t("selectPlaceholder")} />
            </SelectTrigger>
            <SelectContent>
              {options.map((opt) => (
                <SelectItem key={String(opt)} value={String(opt)}>
                  {String(opt)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )
    }

    case "number": {
      const numVal = value !== undefined && value !== null ? String(value) : propSchema.defaultValue !== undefined ? String(propSchema.defaultValue) : ""
      return (
        <div className="flex flex-col gap-1">
          <Label size="s">{propSchema.label}</Label>
          <Input
            size="s"
            type="number"
            value={numVal}
            onChange={(e) => {
              const raw = e.target.value
              if (raw === "") {
                onChange(undefined)
              } else {
                const parsed = Number(raw)
                if (!Number.isNaN(parsed)) onChange(parsed)
              }
            }}
          />
        </div>
      )
    }

    case "icon": {
      return (
        <div className="flex flex-col gap-1">
          <Label size="s">{propSchema.label}</Label>
          <IconSelector
            value={typeof value === "string" ? value : ""}
            onValueChange={(name) => onChange(name)}
          />
        </div>
      )
    }

    case "color": {
      return (
        <div className="flex flex-col gap-1">
          <Label size="s">{propSchema.label}</Label>
          <ColorSelector
            value={typeof value === "string" ? value : undefined}
            onValueChange={(colorId) => onChange(colorId)}
          />
        </div>
      )
    }

    case "slot": {
      return (
        <SlotPropControl
          propSchema={propSchema}
          value={value}
          onChange={onChange}
        />
      )
    }

    case "json": {
      return (
        <div className="flex flex-col gap-1">
          <Label size="s">{propSchema.label}</Label>
          <Textarea
            rows={4}
            value={jsonText}
            onChange={(e) => {
              const next = e.target.value
              setJsonText(next)
              if (!next.trim()) {
                setJsonError(null)
                onChange(undefined)
                return
              }
              try {
                const parsed = JSON.parse(next) as ReliquaryPropValue
                setJsonError(null)
                onChange(parsed)
              } catch (err) {
                setJsonError(err instanceof Error ? err.message : "Invalid JSON")
              }
            }}
            className="font-mono text-xs"
          />
          {jsonError && (
            <span className="text-xs text-(--color-negative-vibrant)">{jsonError}</span>
          )}
        </div>
      )
    }

    case "string":
    default: {
      const strVal = typeof value === "string" ? value : propSchema.defaultValue !== undefined ? String(propSchema.defaultValue) : ""
      const multiline = propSchema.name === "code" || propSchema.name === "content"
      return (
        <div className="flex flex-col gap-1">
          <Label size="s">{propSchema.label}</Label>
          {multiline ? (
            <Textarea
              rows={4}
              value={strVal}
              onChange={(e) => onChange(e.target.value)}
              className="font-mono text-xs"
            />
          ) : (
            <Input
              size="s"
              value={strVal}
              onChange={(e) => onChange(e.target.value)}
            />
          )}
        </div>
      )
    }
  }
}

export function NodeInspectorFields({ node, onChangeNode }: NodePopoverInspectorProps) {
  const t = useTranslations("reliquary.editor")
  const entry = getComponentEntry(node.type)
  const textValue = getTextChildren(node)
  const showTextEditor = Boolean(entry?.textContent || textValue !== "")

  const updateProp = (propName: string, nextVal: ReliquaryPropValue) => {
    onChangeNode((prev) => {
      const nextProps = { ...(prev.props ?? {}) }
      if (nextVal === undefined) {
        delete nextProps[propName]
      } else {
        nextProps[propName] = nextVal
      }
      return {
        ...prev,
        props: Object.keys(nextProps).length > 0 ? nextProps : undefined,
      }
    })
  }

  return (
    <div className="flex flex-col gap-3">
      {showTextEditor && (
        <div className="flex flex-col gap-1">
          <Label size="s">{t("text")}</Label>
          <Textarea
            rows={2}
            value={textValue}
            onChange={(e) =>
              onChangeNode((prev) => setTextChildren(prev, e.target.value))
            }
          />
        </div>
      )}

      {entry && entry.props.length > 0 && (
        <>
          {showTextEditor && <Separator />}
          {entry.props.map((propSchema) => (
            <PropControl
              key={propSchema.name}
              propSchema={propSchema}
              value={node.props?.[propSchema.name]}
              onChange={(nextVal) => updateProp(propSchema.name, nextVal)}
            />
          ))}
        </>
      )}

      <Separator />
      <div className="flex flex-col gap-1">
        <Label size="s">className</Label>
        <Input
          size="s"
          value={typeof node.props?.className === "string" ? node.props.className : ""}
          placeholder={t("tailwindPlaceholder")}
          onChange={(e) =>
            updateProp("className", e.target.value || undefined)
          }
        />
      </div>
    </div>
  )
}

export function NodePopoverInspector({ node, onChangeNode }: NodePopoverInspectorProps) {
  const t = useTranslations("reliquary.editor")
  const entry = getComponentEntry(node.type)

  return (
    <Popover>
      <PopoverTrigger
        type="button"
        size="xs"
        variant="ghost"
        aria-label={t("componentProperties")}
        title={t("properties")}
        className="size-6 p-0"
      >
        <IconSettings className="size-3.5" />
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="max-h-[70vh] w-80 overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <PopoverHeader>
          <PopoverTitle className="flex items-center justify-between gap-2">
            <span>{entry?.label ?? node.type}</span>
            <Badge variant="outline" size="xs">
              {node.type}
            </Badge>
          </PopoverTitle>
        </PopoverHeader>

        <div className="mt-3">
          <NodeInspectorFields node={node} onChangeNode={onChangeNode} />
        </div>
      </PopoverContent>
    </Popover>
  )
}
