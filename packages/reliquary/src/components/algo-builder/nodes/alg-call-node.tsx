"use client"

import * as React from "react"
import { Input } from "@NamelessLiberty/hephaestus"
import { Textarea } from "@NamelessLiberty/hephaestus"
import { AlgoCodeInput } from "../algo-code-input"
import type { AlgoNodeFieldsProps } from "./types"

export function AlgCallNodeFields({ node, onChange }: AlgoNodeFieldsProps) {
  const patch = (fields: Partial<typeof node>) => onChange({ ...node, ...fields })

  return (
    <div className="space-y-3">
      <div className="gap-3 sm:grid-cols-3 grid grid-cols-1">
        <div className="space-y-1">
          <label className="font-medium text-[11px] text-grey-vibrant">Title</label>
          <Input value={node.title ?? ""} onChange={(e) => patch({ title: e.target.value })} placeholder="Call service..." className="h-9 text-xs" />
        </div>
        <div className="space-y-1">
          <label className="font-medium text-[11px] text-grey-vibrant">Assign Result To</label>
          <Input value={node.assignTo ?? ""} onChange={(e) => patch({ assignTo: e.target.value })} placeholder="entity" className="h-9 text-xs font-mono" />
        </div>
        <div className="space-y-1">
          <label className="font-medium text-[11px] text-grey-vibrant">Target Algorithm / URI</label>
          <Input value={node.targetAlg ?? ""} onChange={(e) => patch({ targetAlg: e.target.value })} placeholder="libraryDao.getByAwid" className="h-9 text-xs font-mono" />
        </div>
      </div>

      <AlgoCodeInput
        label="Input / Arguments"
        value={node.callArgs ?? ""}
        language={node.payloadLanguage ?? "typescript"}
        placeholder="dtoIn.awid"
        minRows={2}
        onChange={(callArgs) => patch({ callArgs })}
        onLanguageChange={(payloadLanguage) => patch({ payloadLanguage })}
      />

      <div className="space-y-1">
        <label className="font-medium text-[11px] text-grey-vibrant">Description</label>
        <Textarea value={node.description ?? ""} onChange={(e) => patch({ description: e.target.value })} placeholder="Describe what this call does..." rows={2} className="text-xs" />
      </div>
    </div>
  )
}
