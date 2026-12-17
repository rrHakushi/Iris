"use client"

import React, { useState, useEffect, useRef, useCallback, memo } from "react"
import { useTranslations } from "next-intl"
import {
  Button,
  Card,
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  cn,
} from "@NamelessLiberty/hephaestus"
import { IconSearch, IconX } from "@NamelessLiberty/hephaestus/icons"
import { elysia } from "@/lib/elysia"

export interface KiroshiSearchInputProps {
  initialValue?: string
  variant?: "hero" | "compact"
  placeholder?: string
  autoFocus?: boolean
  onSubmit: (query: string) => void
  className?: string
}

export const KiroshiSearchInput = memo(function KiroshiSearchInput({
  initialValue = "",
  variant = "compact",
  placeholder,
  autoFocus = false,
  onSubmit,
  className,
}: KiroshiSearchInputProps): React.JSX.Element {
  const t = useTranslations("kiroshi.searchInput")
  const resolvedPlaceholder = placeholder ?? t("placeholder")
  const [query, setQuery] = useState(initialValue)
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [focusedIndex, setFocusedIndex] = useState(-1)
  const [isFocused, setIsFocused] = useState(false)
  const hasUserTypedRef = useRef(false)
  const lastRequestIdRef = useRef(0)
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setQuery(initialValue)
    hasUserTypedRef.current = false
    setShowSuggestions(false)
  }, [initialValue])

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setShowSuggestions(false)
        setIsFocused(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  useEffect(() => {
    if (!hasUserTypedRef.current || !isFocused) {
      setSuggestions([])
      setShowSuggestions(false)
      return
    }

    const trimmed = query.trim()
    if (trimmed.length < 2) {
      setSuggestions([])
      setShowSuggestions(false)
      return
    }

    const requestId = ++lastRequestIdRef.current

    const timer = setTimeout(async () => {
      try {
        const res = await elysia.kiroshi.suggestions.get({
          query: { q: trimmed },
        })

        if (requestId !== lastRequestIdRef.current) return

        if (res.data) {
          let list: string[] = []
          if ("suggestions" in res.data && Array.isArray(res.data.suggestions)) {
            list = res.data.suggestions.filter((item: unknown): item is string => typeof item === "string")
          } else if (Array.isArray(res.data) && Array.isArray(res.data[1])) {
            list = res.data[1].filter((item: unknown): item is string => typeof item === "string")
          }

          if (list.length > 0 && isFocused) {
            setSuggestions(list.slice(0, 8))
            setShowSuggestions(true)
            setFocusedIndex(-1)
          } else {
            setSuggestions([])
            setShowSuggestions(false)
          }
        }
      } catch {
        if (requestId === lastRequestIdRef.current) {
          setSuggestions([])
          setShowSuggestions(false)
        }
      }
    }, 150)

    return () => clearTimeout(timer)
  }, [query, isFocused])

  const handleSubmit = useCallback(
    (targetQuery: string) => {
      const clean = targetQuery.trim()
      if (!clean) return
      hasUserTypedRef.current = false
      setShowSuggestions(false)
      setIsFocused(false)
      setQuery(clean)
      onSubmit(clean)
    },
    [onSubmit]
  )

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showSuggestions || suggestions.length === 0) {
      if (e.key === "Enter") {
        e.preventDefault()
        handleSubmit(query)
      }
      return
    }

    if (e.key === "ArrowDown") {
      e.preventDefault()
      setFocusedIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : 0))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setFocusedIndex((prev) => (prev > 0 ? prev - 1 : suggestions.length - 1))
    } else if (e.key === "Enter") {
      e.preventDefault()
      if (focusedIndex >= 0 && suggestions[focusedIndex]) {
        handleSubmit(suggestions[focusedIndex])
      } else {
        handleSubmit(query)
      }
    } else if (e.key === "Escape") {
      setShowSuggestions(false)
    }
  }

  const isHero = variant === "hero"

  return (
    <div ref={containerRef} className={cn("relative w-full", className)}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          handleSubmit(query)
        }}
      >
        <InputGroup
          size={isHero ? "l" : "m"}
          className={cn(
            "bg-(--background)/70 transition-all",
            isHero ? "h-12 sm:h-14" : "h-9"
          )}
        >
          {!isHero && (
            <InputGroupAddon align="inline-start">
              <IconSearch className="size-4" aria-hidden="true" />
            </InputGroupAddon>
          )}

          <InputGroupInput
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              hasUserTypedRef.current = true
              setQuery(e.target.value)
            }}
            onKeyDown={handleKeyDown}
            onFocus={() => {
              setIsFocused(true)
              if (hasUserTypedRef.current && suggestions.length > 0) {
                setShowSuggestions(true)
              }
            }}
            placeholder={resolvedPlaceholder}
            autoFocus={autoFocus}
            className={cn(isHero ? "text-sm sm:text-base" : "text-xs sm:text-sm")}
          />

          {query.trim().length > 0 && (
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => {
                  setQuery("")
                  setSuggestions([])
                  setShowSuggestions(false)
                  hasUserTypedRef.current = false
                  inputRef.current?.focus()
                }}
                aria-label={t("clearInput")}
              >
                <IconX className={cn(isHero ? "size-4" : "size-3.5")} aria-hidden="true" />
              </InputGroupButton>
            </InputGroupAddon>
          )}

          {isHero && (
            <InputGroupAddon align="inline-end" className="pe-1.5">
              <Button type="submit" variant="ghost" size="s" iconOnly aria-label={t("search")}>
                <IconSearch className="size-4" />
              </Button>
            </InputGroupAddon>
          )}
        </InputGroup>
      </form>

      {/* Autocomplete Suggestions Dropdown */}
      {showSuggestions && suggestions.length > 0 && (
        <Card
          role="listbox"
          effect="frost"
          className={cn(
            "absolute top-full z-50 w-full gap-0.5 p-1 text-start shadow-xl",
            isHero ? "mt-2" : "mt-1.5"
          )}
        >
          {suggestions.map((sug, idx) => {
            const isItemFocused = focusedIndex === idx
            return (
              <button
                key={sug}
                type="button"
                role="option"
                aria-selected={isItemFocused}
                onClick={() => handleSubmit(sug)}
                onMouseEnter={() => setFocusedIndex(idx)}
                className={cn(
                  "flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-start text-sm transition-colors",
                  isItemFocused
                    ? "bg-(--accent) font-medium text-(--foreground)"
                    : "text-(--color-grey-vibrant) hover:bg-(--accent)/60 hover:text-(--foreground)"
                )}
              >
                <IconSearch className="size-3.5 shrink-0 text-(--color-grey-vibrant)" />
                <span className="truncate">{sug}</span>
              </button>
            )
          })}
        </Card>
      )}
    </div>
  )
})
