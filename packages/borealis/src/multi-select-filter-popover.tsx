"use client"

import React, { useMemo } from "react"
import { useTranslations } from "next-intl"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  cn,
} from "@NamelessLiberty/hephaestus"

export interface MultiSelectOption {
  value: string
  label: string
  count?: number
}

export interface MultiSelectFilterPopoverProps {
  label: string
  allLabel?: string
  options: MultiSelectOption[]
  selected: string[]
  onChange: (selected: string[]) => void
  searchable?: boolean
  className?: string
}

export function MultiSelectFilterPopover({
  label,
  options,
  selected,
  onChange,
  className,
}: MultiSelectFilterPopoverProps): React.JSX.Element {
  const t = useTranslations("borealis.common")
  const hasSelection = selected.length > 0

  const selectedText = useMemo(() => {
    if (!hasSelection) return label
    return selected
      .map((val) => options.find((o) => o.value === val)?.label ?? val)
      .join(", ")
  }, [hasSelection, label, options, selected])

  return (
    <Select multiple value={selected} onValueChange={onChange}>
      <SelectTrigger
        size="s"
        showIcon={!hasSelection}
        aria-label={label}
        title={hasSelection ? selectedText : undefined}
        className={cn(
          "w-auto min-w-0 shrink-0 rounded-full text-xs",
          hasSelection
            ? "border-primary/40 bg-primary-vibrant/15 text-primary-vibrant hover:bg-primary-vibrant/20"
            : "bg-(--background)/60 text-grey-vibrant hover:text-(--foreground)",
          className
        )}
      >
        <span className="relative inline-flex min-w-0 items-center">
          <span aria-hidden="true" className={cn("invisible font-medium whitespace-nowrap", hasSelection && "pe-6")}>
            {label}
          </span>
          <SelectValue className={cn("absolute inset-0 truncate font-medium", hasSelection ? "text-primary-vibrant" : "text-inherit")}>
            {selectedText}
          </SelectValue>
        </span>
      </SelectTrigger>

      <SelectContent className="min-w-48">
        {options.length === 0 ? (
          <div className="p-3 text-center text-xs text-grey-vibrant">{t("noOptions")}</div>
        ) : (
          options.map((opt) => (
            <SelectItem
              key={opt.value}
              value={opt.value}
              textValue={opt.label}
              showCheck={false}
              className="text-xs data-[selected=true]:bg-primary-vibrant/15! data-[selected=true]:font-semibold data-[selected=true]:text-primary-vibrant!"
            >
              <span className="flex items-center justify-between gap-3">
                <span className="truncate">{opt.label}</span>
                {opt.count !== undefined && (
                  <span className="font-mono text-[11px] opacity-70 tabular-nums">{opt.count}</span>
                )}
              </span>
            </SelectItem>
          ))
        )}
      </SelectContent>
    </Select>
  )
}
