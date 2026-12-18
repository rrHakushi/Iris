"use client"

import * as React from "react"
import {
  Badge,
  Button,
  COMPONENT_CATEGORIES,
  COMPONENT_REGISTRY,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Input,
  ScrollContainer,
  type ComponentCategory,
  type ComponentRegistryEntry,
} from "@NamelessLiberty/hephaestus"
import { LazyIcon } from "@NamelessLiberty/hephaestus/icons"
import { useTranslations } from "next-intl"

export interface ComponentPickerDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelect: (type: string) => void
  title?: string
  description?: string
  filter?: (entry: ComponentRegistryEntry) => boolean
}

export function ComponentPickerDialog({ open, onOpenChange, onSelect, title = "Add Hephaestus Component", description = "Choose any component from the Hephaestus registry.", filter }: ComponentPickerDialogProps) {
  const tUi = useTranslations("reliquary.editor")
  const t = useTranslations("reliquary.editor")
  const [query, setQuery] = React.useState("")
  const [category, setCategory] = React.useState<"all" | ComponentCategory>("all")

  React.useEffect(() => {
    if (!open) {
      setQuery("")
      setCategory("all")
    }
  }, [open])

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    return COMPONENT_REGISTRY.filter((entry) => {
      if (filter && !filter(entry)) return false
      if (category !== "all" && entry.category !== category) return false
      if (!q) return true
      return entry.name.toLowerCase().includes(q) || entry.label.toLowerCase().includes(q) || entry.description.toLowerCase().includes(q) || entry.category.toLowerCase().includes(q)
    })
  }, [category, filter, query])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="xl" className="max-h-[85vh]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("searchComponents")} autoFocus />

        <div className="gap-1.5 flex flex-wrap">
          <Button type="button" size="xs" variant={category === "all" ? "primary" : "outline"} onClick={() => setCategory("all")}>
            {tUi("all")}
          </Button>
          {COMPONENT_CATEGORIES.map((cat) => (
            <Button key={cat.id} type="button" size="xs" variant={category === cat.id ? "primary" : "outline"} onClick={() => setCategory(cat.id)}>
              {cat.label}
            </Button>
          ))}
        </div>

        <ScrollContainer className="pe-1 max-h-[45vh]">
          {filtered.length === 0 ? (
            <div className="py-8 text-sm text-center text-(--color-grey-vibrant)">{tUi("noMatchingComponents")}</div>
          ) : (
            <div className="gap-2 sm:grid-cols-2 grid grid-cols-1">
              {filtered.map((entry) => (
                <Button
                  key={entry.name}
                  type="button"
                  variant="outline"
                  onClick={() => {
                    onSelect(entry.name)
                    onOpenChange(false)
                  }}
                  className="gap-1 p-3 h-auto flex-col items-start justify-start text-start whitespace-normal"
                >
                  <div className="gap-2 flex w-full items-center justify-between">
                    <span className="gap-2 font-medium flex items-center">
                      <LazyIcon name={entry.icon} size={16} />
                      <span>{entry.label}</span>
                    </span>
                    <Badge variant="outline" size="xs">
                      {entry.category}
                    </Badge>
                  </div>
                  <span className="text-xs font-normal text-(--color-grey-vibrant)">{entry.description}</span>
                </Button>
              ))}
            </div>
          )}
        </ScrollContainer>
      </DialogContent>
    </Dialog>
  )
}
