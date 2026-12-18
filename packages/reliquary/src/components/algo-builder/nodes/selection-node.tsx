"use client"

import * as React from "react"
import { IconPlus, IconTrash } from "@NamelessLiberty/hephaestus/icons"
import { Button } from "@NamelessLiberty/hephaestus"
import { Input } from "@NamelessLiberty/hephaestus"
import { Textarea } from "@NamelessLiberty/hephaestus"
import { AlgoCodeInput } from "../algo-code-input"
import { generateAlgoId } from "../types"
import type { AlgoNodeFieldsProps } from "./types"

export function SelectionNodeFields({ node, onChange }: AlgoNodeFieldsProps) {
  const patch = (fields: Partial<typeof node>) => onChange({ ...node, ...fields })

  return (
    <div className="space-y-3">
      <div className="gap-3 sm:grid-cols-3 grid grid-cols-1">
        <div className="space-y-1">
          <label className="font-medium text-[11px] text-grey-vibrant">Branch Mode</label>
          <select
            value={node.selectionMode ?? "if_else"}
            onChange={(e) => {
              const mode = e.target.value as "if_else" | "switch"
              patch({
                selectionMode: mode,
                cases:
                  mode === "switch" && (!node.cases || node.cases.length === 0)
                    ? [
                        {
                          id: generateAlgoId("case"),
                          label: "case A",
                          children: [],
                        },
                      ]
                    : node.cases,
              })
            }}
            className="h-9 border-input px-3 py-1 text-xs shadow-xs flex w-full rounded-md border bg-background"
          >
            <option value="if_else">If / Else</option>
            <option value="switch">Switch / Case</option>
          </select>
        </div>

        <div className="space-y-1 sm:col-span-2">
          <label className="font-medium text-[11px] text-grey-vibrant">Title</label>
          <Input value={node.title ?? ""} onChange={(e) => patch({ title: e.target.value })} placeholder="Selection title..." className="h-9 text-xs" />
        </div>
      </div>

      <AlgoCodeInput
        label={node.selectionMode === "switch" ? "Switch Expression" : "If Condition"}
        value={node.condition ?? ""}
        language={node.payloadLanguage ?? "typescript"}
        placeholder="user.role === 'ADMIN'"
        minRows={2}
        onChange={(condition) => patch({ condition })}
        onLanguageChange={(payloadLanguage) => patch({ payloadLanguage })}
      />

      {node.selectionMode === "switch" && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-medium text-[11px] text-grey-vibrant">Switch Cases</span>
            <Button
              type="button"
              size="s"
              variant="outline"
              className="h-7 px-2 text-xs"
              onClick={() =>
                patch({
                  cases: [
                    ...(node.cases ?? []),
                    {
                      id: generateAlgoId("case"),
                      label: `case ${(node.cases?.length ?? 0) + 1}`,
                      children: [],
                    },
                  ],
                })
              }
            >
              <IconPlus className="me-1 size-3.5" />
              Add Case
            </Button>
          </div>
          <div className="space-y-1.5">
            {(node.cases ?? []).map((c, idx) => (
              <div key={c.id} className="gap-2 flex items-center">
                <Input
                  value={c.label}
                  onChange={(e) => {
                    const nextCases = [...(node.cases ?? [])]
                    nextCases[idx] = { ...c, label: e.target.value }
                    patch({ cases: nextCases })
                  }}
                  className="h-8 text-xs font-mono"
                />
                <Button
                  type="button"
                  size="s"
                  variant="ghost"
                  className="size-8 text-negative-vibrant"
                  onClick={() =>
                    patch({
                      cases: (node.cases ?? []).filter((item) => item.id !== c.id),
                    })
                  }
                >
                  <IconTrash className="size-3.5" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-1">
        <label className="font-medium text-[11px] text-grey-vibrant">Description</label>
        <Textarea value={node.description ?? ""} onChange={(e) => patch({ description: e.target.value })} placeholder="Describe branching logic..." rows={2} className="text-xs" />
      </div>
    </div>
  )
}
