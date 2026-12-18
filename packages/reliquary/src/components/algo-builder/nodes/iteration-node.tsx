"use client"

import * as React from "react"
import { Input } from "@NamelessLiberty/hephaestus"
import { Textarea } from "@NamelessLiberty/hephaestus"
import { AlgoCodeInput } from "../algo-code-input"
import type { AlgoNode } from "../types"
import type { AlgoNodeFieldsProps } from "./types"

export function IterationNodeFields({ node, onChange }: AlgoNodeFieldsProps) {
  const patch = (fields: Partial<AlgoNode>) => onChange({ ...node, ...fields })
  const isForEach = node.loopType === "for_each" || !node.loopType

  return (
    <div className="space-y-3">
      <div className="gap-3 sm:grid-cols-3 grid grid-cols-1">
        <div className="space-y-1">
          <label className="font-medium text-[11px] text-grey-vibrant">Loop Type</label>
          <select value={node.loopType ?? "for_each"} onChange={(e) => patch({ loopType: e.target.value as AlgoNode["loopType"] })} className="h-9 border-input px-3 py-1 text-xs shadow-xs flex w-full rounded-md border bg-background">
            <option value="for_each">For Each</option>
            <option value="for">For</option>
            <option value="while">While</option>
            <option value="do_while">Do While</option>
          </select>
        </div>

        <div className="space-y-1 sm:col-span-2">
          <label className="font-medium text-[11px] text-grey-vibrant">Title</label>
          <Input value={node.title ?? ""} onChange={(e) => patch({ title: e.target.value })} placeholder="Iterate items..." className="h-9 text-xs" />
        </div>
      </div>

      {isForEach ? (
        <div className="gap-3 sm:grid-cols-2 grid grid-cols-1">
          <div className="space-y-1">
            <label className="font-medium text-[11px] text-grey-vibrant">Iterator Var</label>
            <Input value={node.iterator ?? ""} onChange={(e) => patch({ iterator: e.target.value })} placeholder="author" className="h-9 text-xs font-mono" />
          </div>
          <div className="space-y-1">
            <label className="font-medium text-[11px] text-grey-vibrant">Collection</label>
            <Input value={node.collection ?? ""} onChange={(e) => patch({ collection: e.target.value })} placeholder="dtoIn.authorOidList" className="h-9 text-xs font-mono" />
          </div>
        </div>
      ) : (
        <AlgoCodeInput
          label="Loop Condition"
          value={node.condition ?? ""}
          language={node.payloadLanguage ?? "typescript"}
          placeholder="i < items.length"
          minRows={2}
          onChange={(condition) => patch({ condition })}
          onLanguageChange={(payloadLanguage) => patch({ payloadLanguage })}
        />
      )}

      <div className="space-y-1">
        <label className="font-medium text-[11px] text-grey-vibrant">Description</label>
        <Textarea value={node.description ?? ""} onChange={(e) => patch({ description: e.target.value })} placeholder="Describe loop behavior..." rows={2} className="text-xs" />
      </div>
    </div>
  )
}
