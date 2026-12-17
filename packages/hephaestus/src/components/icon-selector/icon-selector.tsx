"use client"

import * as React from "react"
import { IconSearch, IconX } from "../../icons"
import { ICON_REGISTRY, LazyIcon, type IconRegistryEntry } from "../../icons/registry"
import { Input } from "../input/input"
import { cn } from "../../lib/utils"

export interface IconSelectorExtraItem {
  id: string
  label: string
  render: (className?: string) => React.ReactNode
}

export interface IconSelectorProps extends Omit<React.ComponentPropsWithoutRef<"div">, "onChange"> {
  /** Currently selected icon name (e.g. `"IconBookmark"`) or extra item id. */
  value?: string
  /** Callback fired when an icon is selected. */
  onValueChange?: (name: string) => void
  /** Search input placeholder. Defaults to `"Search icons..."`. */
  placeholder?: string
  /** Maximum number of registry icons rendered at once to keep lazy loading lightweight. Defaults to `36`. */
  maxVisible?: number
  /** Optional custom/app icon entries shown before registry icons. */
  extraItems?: IconSelectorExtraItem[]
  /** Registry entries to search. Defaults to {@link ICON_REGISTRY}. */
  icons?: IconRegistryEntry[]
}

/**
 * Searchable, lazy-loaded icon picker backed by {@link ICON_REGISTRY}.
 */
export function IconSelector({
  value,
  onValueChange,
  placeholder = "Search icons...",
  maxVisible = 36,
  extraItems = [],
  icons = ICON_REGISTRY,
  className,
  ...props
}: IconSelectorProps) {
  const [query, setQuery] = React.useState("")

  const normalizedQuery = query.trim().toLowerCase()

  const filteredExtra = React.useMemo(() => {
    if (!normalizedQuery) return extraItems
    return extraItems.filter(
      (item) =>
        item.label.toLowerCase().includes(normalizedQuery) ||
        item.id.toLowerCase().includes(normalizedQuery)
    )
  }, [extraItems, normalizedQuery])

  const filteredIcons = React.useMemo(() => {
    if (!normalizedQuery) {
      const visible = icons.slice(0, maxVisible)
      if (value && !visible.some((entry) => entry.name === value)) {
        const selectedEntry = icons.find((entry) => entry.name === value)
        if (selectedEntry) {
          return [selectedEntry, ...visible.slice(0, Math.max(0, maxVisible - 1))]
        }
      }
      return visible
    }
    return icons
      .filter(
        (entry) =>
          entry.label.toLowerCase().includes(normalizedQuery) ||
          entry.name.toLowerCase().includes(normalizedQuery) ||
          entry.category.toLowerCase().includes(normalizedQuery)
      )
      .slice(0, maxVisible)
  }, [icons, normalizedQuery, maxVisible, value])

  return (
    <div data-slot="icon-selector" className={cn("space-y-2", className)} {...props}>
      <div className="relative flex items-center">
        <IconSearch className="pointer-events-none absolute start-2.5 size-3.5 text-(--color-grey-vibrant)" />
        <Input
          size="s"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          className="ps-8 pe-7"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Clear icon search"
            className="absolute end-2 flex size-4 cursor-pointer items-center justify-center text-(--color-grey-vibrant) hover:text-(--foreground)"
          >
            <IconX className="size-3.5" />
          </button>
        )}
      </div>

      <div className="no-scrollbar flex max-h-28 flex-wrap items-center gap-1 overflow-y-auto rounded-xl border border-(--border) bg-(--surface)/40 p-1.5">
        {filteredExtra.map((item) => {
          const isSelected = value === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onValueChange?.(item.id)}
              title={item.label}
              aria-label={item.label}
              className={cn(
                "flex size-7 cursor-pointer items-center justify-center rounded-lg border transition-colors",
                isSelected
                  ? "border-(--color-primary-vibrant)/60 bg-(--color-primary-vibrant)/15 text-(--color-primary-vibrant)"
                  : "border-(--border)/50 bg-(--background)/40 text-(--color-grey-vibrant) hover:text-(--foreground)"
              )}
            >
              {item.render("size-4")}
            </button>
          )
        })}

        {filteredIcons.map((entry) => {
          const isSelected = value === entry.name
          return (
            <button
              key={entry.name}
              type="button"
              onClick={() => onValueChange?.(entry.name)}
              title={entry.label}
              aria-label={entry.label}
              className={cn(
                "flex size-7 cursor-pointer items-center justify-center rounded-lg border transition-colors",
                isSelected
                  ? "border-(--color-primary-vibrant)/60 bg-(--color-primary-vibrant)/15 text-(--color-primary-vibrant)"
                  : "border-(--border)/50 bg-(--background)/40 text-(--color-grey-vibrant) hover:text-(--foreground)"
              )}
            >
              <LazyIcon
                name={entry.name}
                className="size-4"
                fallback={<span className="size-3.5 animate-pulse rounded bg-(--accent)" />}
              />
            </button>
          )
        })}

        {filteredExtra.length === 0 && filteredIcons.length === 0 && (
          <div className="w-full py-2 text-center text-xs text-(--color-grey-vibrant)">
            No matching icons
          </div>
        )}
      </div>
    </div>
  )
}
