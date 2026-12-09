"use client"

import React, { useRef, useEffect, useState, useMemo } from "react"
import { useTranslations } from "next-intl"
import { IconSearch, IconX, IconLoader2, IconTag, IconWorldDownload, IconCheck } from "@NamelessLiberty/hephaestus/icons"
import {
  Button,
  Card,
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  cn,
} from "@NamelessLiberty/hephaestus"
import { useIsMobile } from "@workspace/ui/hooks/use-mobile"
import { type BrowseCategory, BROWSE_CATEGORIES, parseCategoryTag } from "@NamelessLiberty/borealis/lib/browse-history"
import { getCategoryLabel } from "./browse-category-nav"

interface BrowseSearchBarProps {
  category?: BrowseCategory
  categoryLabel?: string
  value: string
  onChange: (value: string) => void
  onClear: () => void
  onSwitchCategory?: (category: BrowseCategory) => void
  onSubmit?: (e: React.FormEvent) => void
  isLoading?: boolean
  showExternalButton?: boolean
  isSearchingExternal?: boolean
  isExternalDisabled?: boolean
  onSearchExternal?: () => void
  className?: string
}

export function BrowseSearchBar({
  category,
  value,
  onChange,
  onClear,
  onSwitchCategory,
  onSubmit,
  isLoading = false,
  showExternalButton = false,
  isSearchingExternal = false,
  isExternalDisabled = false,
  onSearchExternal,
  className,
}: BrowseSearchBarProps) {
  const t = useTranslations("browse")
  const inputRef = useRef<HTMLInputElement>(null)
  const isMobile = useIsMobile()
  const [mounted, setMounted] = useState(false)
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(0)

  useEffect(() => {
    setMounted(true)
  }, [])

  const placeholderText = useMemo(() => {
    if (category === "music") {
      return t("searchPlaceholderMusic")
    }
    return mounted && isMobile ? t("searchPlaceholderPhone") : t("searchPlaceholderDesktop")
  }, [category, mounted, isMobile, t])

  const tagQuery = useMemo(() => {
    const match = value.match(/(?:^|\s)@([a-zA-Z0-9]*)$/)
    return match ? match[1]!.toLowerCase() : null
  }, [value])

  const suggestions = useMemo(() => {
    if (tagQuery === null) return []
    return BROWSE_CATEGORIES.filter(
      (c) =>
        c.key.toLowerCase().startsWith(tagQuery) ||
        c.singularLabel.toLowerCase().startsWith(tagQuery) ||
        c.tag.toLowerCase().includes(tagQuery)
    )
  }, [tagQuery])

  useEffect(() => {
    if (tagQuery !== null && suggestions.length > 0) {
      setShowSuggestions(true)
      setActiveSuggestionIndex(0)
    } else {
      setShowSuggestions(false)
    }
  }, [tagQuery, suggestions.length])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value

    if (onSwitchCategory) {
      const parsed = parseCategoryTag(raw)
      if (parsed.hasTag && parsed.category) {
        onSwitchCategory(parsed.category)
        onChange(parsed.cleanQuery)
        setShowSuggestions(false)
        return
      }
    }

    onChange(raw)
  }

  const handleSelectCategorySuggestion = (cat: BrowseCategory) => {
    if (onSwitchCategory) {
      onSwitchCategory(cat)
    }
    const cleaned = value.replace(/(?:^|\s)@[a-zA-Z0-9]*$/, "").trim()
    onChange(cleaned)
    setShowSuggestions(false)
    inputRef.current?.focus()
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (showSuggestions && suggestions.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault()
        setActiveSuggestionIndex((prev) => (prev + 1) % suggestions.length)
        return
      }
      if (e.key === "ArrowUp") {
        e.preventDefault()
        setActiveSuggestionIndex((prev) => (prev - 1 + suggestions.length) % suggestions.length)
        return
      }
      if (e.key === "Enter" || e.key === "Tab") {
        const selected = suggestions[activeSuggestionIndex]
        if (selected) {
          e.preventDefault()
          handleSelectCategorySuggestion(selected.key)
          return
        }
      }
      if (e.key === "Escape") {
        e.preventDefault()
        setShowSuggestions(false)
        return
      }
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (showSuggestions && suggestions[activeSuggestionIndex]) {
          handleSelectCategorySuggestion(suggestions[activeSuggestionIndex]!.key)
          return
        }
        onSubmit?.(e)
      }}
      role="search"
      className={cn("relative w-full", className)}
    >
      <label htmlFor="browse-search-input" className="sr-only">
        {t("searchTitles")}
      </label>

      <InputGroup size="l" borderRadius="xl" className="h-11 bg-(--background)/70">
        <InputGroupAddon align="inline-start">
          {isLoading ? (
            <IconLoader2 className="size-4.5 animate-spin text-primary" aria-hidden="true" />
          ) : (
            <IconSearch className="size-4.5" aria-hidden="true" />
          )}
        </InputGroupAddon>

        <InputGroupInput
          ref={inputRef}
          id="browse-search-input"
          type="text"
          name="browse-search"
          value={value}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onBlur={() => {
            setTimeout(() => setShowSuggestions(false), 200)
          }}
          onFocus={() => {
            if (tagQuery !== null && suggestions.length > 0) {
              setShowSuggestions(true)
            }
          }}
          placeholder={placeholderText}
          autoComplete="off"
          spellCheck={false}
          className="text-sm"
        />

        {(showExternalButton || value) && (
          <InputGroupAddon align="inline-end" className="gap-1">
            {showExternalButton && (
              <Tooltip delayDuration={150}>
                <TooltipTrigger>
                  <InputGroupButton
                    type="button"
                    variant={isExternalDisabled ? "outline" : "ghost"}
                    size="icon-s"
                    disabled={isSearchingExternal || isExternalDisabled}
                    onClick={() => onSearchExternal?.()}
                    aria-label={isExternalDisabled ? "External sources already fetched" : "Search external sources"}
                    className={cn(isExternalDisabled && "border-primary/40 text-primary")}
                  >
                    {isSearchingExternal ? (
                      <IconLoader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
                    ) : isExternalDisabled ? (
                      <IconCheck className="size-4 text-primary" aria-hidden="true" />
                    ) : (
                      <IconWorldDownload className="size-4" aria-hidden="true" />
                    )}
                  </InputGroupButton>
                </TooltipTrigger>
                <TooltipContent>
                  {isExternalDisabled ? "External sources fetched" : "Search external sources"}
                </TooltipContent>
              </Tooltip>
            )}

            {value && (
              <InputGroupButton
                type="button"
                variant="ghost"
                size="icon-s"
                onClick={() => {
                  onClear()
                  setShowSuggestions(false)
                  inputRef.current?.focus()
                }}
                aria-label={t("clearSearch")}
              >
                <IconX className="size-4" aria-hidden="true" />
              </InputGroupButton>
            )}
          </InputGroupAddon>
        )}
      </InputGroup>

      {/* Category Autocomplete Dropdown when typing @ */}
      {showSuggestions && suggestions.length > 0 && (
        <Card
          variant="default"
          size="s"
          borderRadius="xl"
          effect="frost"
          className="absolute start-0 top-full z-30 mt-1.5 w-72 gap-1 p-1.5 shadow-2xl"
        >
          <div className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            <IconTag className="size-3" aria-hidden="true" />
            <span>{t("switchCategory")}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            {suggestions.map((cat, idx) => (
              <Button
                key={cat.key}
                type="button"
                variant={idx === activeSuggestionIndex ? "primary" : "ghost"}
                size="s"
                borderRadius="l"
                onClick={() => handleSelectCategorySuggestion(cat.key)}
                className="w-full justify-between px-2.5 text-xs"
              >
                <span className="font-mono">{cat.tag}</span>
                <span className={cn("text-[11px]", idx === activeSuggestionIndex ? "text-white/90" : "text-muted-foreground")}>
                  {getCategoryLabel(cat.key, t)}
                </span>
              </Button>
            ))}
          </div>
        </Card>
      )}
    </form>
  )
}
