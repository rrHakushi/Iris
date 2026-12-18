"use client"

import * as React from "react"
import { Input } from "@NamelessLiberty/hephaestus"
import { Textarea } from "@NamelessLiberty/hephaestus"
import { AlgoCodeInput } from "../algo-code-input"
import type { AlgoNodeFieldsProps } from "./types"

export function ReturnNodeFields({ node, onChange }: AlgoNodeFieldsProps) {
  const patch = (fields: Partial<typeof node>) => onChange({ ...node, ...fields })

  return (
    <div className="space-y-3">
      <div className="gap-3 sm:grid-cols-2 grid grid-cols-1">
        <div className="space-y-1">
          <label className="font-medium text-[11px] text-grey-vibrant">Title</label>
          <Input value={node.title ?? ""} onChange={(e) => patch({ title: e.target.value })} placeholder="Return response..." className="h-9 text-xs" />
        </div>
        <div className="space-y-1">
          <label className="font-medium text-[11px] text-grey-vibrant">Return Type</label>
          <Input value={node.returnType ?? ""} onChange={(e) => patch({ returnType: e.target.value })} placeholder="DtoOut" className="h-9 text-xs font-mono" />
        </div>
      </div>

      <AlgoCodeInput
        label="Return Expression / Value"
        value={node.returnValue ?? ""}
        language={node.payloadLanguage ?? "typescript"}
        placeholder="{ success: true, data: entity }"
        minRows={2}
        onChange={(returnValue) => patch({ returnValue })}
        onLanguageChange={(payloadLanguage) => patch({ payloadLanguage })}
      />

      <div className="space-y-1">
        <label className="font-medium text-[11px] text-grey-vibrant">Description</label>
        <Textarea value={node.description ?? ""} onChange={(e) => patch({ description: e.target.value })} placeholder="Describe returned payload..." rows={2} className="text-xs" />
      </div>
    </div>
  )
}
