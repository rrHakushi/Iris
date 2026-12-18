"use client"

import * as React from "react"
import { Input } from "@NamelessLiberty/hephaestus"
import { Textarea } from "@NamelessLiberty/hephaestus"
import type { AlgoNodeFieldsProps } from "./types"

export function TryCatchFinallyNodeFields({ node, onChange }: AlgoNodeFieldsProps) {
  const patch = (fields: Partial<typeof node>) => onChange({ ...node, ...fields })

  return (
    <div className="space-y-3">
      <div className="gap-3 sm:grid-cols-3 grid grid-cols-1">
        <div className="space-y-1 sm:col-span-2">
          <label className="font-medium text-[11px] text-grey-vibrant">Title</label>
          <Input value={node.title ?? ""} onChange={(e) => patch({ title: e.target.value })} placeholder="Execute protected block..." className="h-9 text-xs" />
        </div>
        <div className="space-y-1">
          <label className="font-medium text-[11px] text-grey-vibrant">Catch Variable</label>
          <Input value={node.catchVar ?? "err"} onChange={(e) => patch({ catchVar: e.target.value })} placeholder="err" className="h-9 text-xs font-mono" />
        </div>
      </div>

      <div className="space-y-1">
        <label className="font-medium text-[11px] text-grey-vibrant">Description</label>
        <Textarea value={node.description ?? ""} onChange={(e) => patch({ description: e.target.value })} placeholder="Describe exception handling..." rows={2} className="text-xs" />
      </div>
    </div>
  )
}
