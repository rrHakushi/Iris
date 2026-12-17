"use client"

import * as React from "react"
import {
  Alert,
  AlertBody,
  AlertHeader,
  Button,
  CopyButton,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Textarea,
} from "@NamelessLiberty/hephaestus"
import { validateReliquarySchema } from "../ast-utils"
import type { ReliquarySchema } from "../types"

export interface JsonEditorDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  schema: ReliquarySchema
  onApply: (nextSchema: ReliquarySchema) => void
}

export function JsonEditorDialog({
  open,
  onOpenChange,
  schema,
  onApply,
}: JsonEditorDialogProps) {
  const [text, setText] = React.useState("")
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (open) {
      setText(JSON.stringify(schema, null, 2))
      setError(null)
    }
  }, [open, schema])

  const handleApply = () => {
    try {
      const parsed = JSON.parse(text)
      const validation = validateReliquarySchema(parsed)
      if (!validation.ok) {
        setError(validation.error)
        return
      }
      onApply(validation.schema)
      onOpenChange(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid JSON syntax")
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="xl" className="max-h-[85vh]">
        <DialogHeader>
          <DialogTitle>Reliquary JSON Schema</DialogTitle>
          <DialogDescription>
            Edit the raw v1 Reliquary JSON AST directly.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <Alert priority="high">
            <AlertHeader>Invalid Schema</AlertHeader>
            <AlertBody>{error}</AlertBody>
          </Alert>
        )}

        <Textarea
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            if (error) setError(null)
          }}
          rows={18}
          spellCheck={false}
          className="font-mono text-xs"
        />

        <DialogFooter>
          <CopyButton value={text} />
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" variant="primary" onClick={handleApply}>
            Apply JSON
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
