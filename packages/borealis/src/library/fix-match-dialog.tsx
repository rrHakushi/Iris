"use client"

import React, { useState } from "react"
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Input,
  Spinner,
  toast,
} from "@NamelessLiberty/hephaestus"
import { IconSearch } from "@NamelessLiberty/hephaestus/icons"
import { borealisLibraryClient, getBorealisApiBase } from "./library-client"

export interface FixMatchDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  libraryId: string
  itemId: string
  mediaType: "ANIME" | "TV" | "MOVIE" | "BOOK"
  initialQuery: string
  onMatched: () => void
}

interface SearchHit {
  id: number
  titlePrimary: string
  coverImage?: string | null
  seasonYear?: number | null
  firstAiredYear?: number | null
  releaseDateYear?: number | null
}

export function FixMatchDialog({
  open,
  onOpenChange,
  libraryId,
  itemId,
  mediaType,
  initialQuery,
  onMatched,
}: FixMatchDialogProps) {
  const [q, setQ] = useState(initialQuery)
  const [results, setResults] = useState<SearchHit[]>([])
  const [searching, setSearching] = useState(false)
  const [savingId, setSavingId] = useState<number | null>(null)

  const handleSearch = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!q.trim()) return
    setSearching(true)
    try {
      const cat = mediaType === "ANIME" ? "anime" : mediaType === "TV" ? "tv" : mediaType === "BOOK" ? "books" : "movies"
      const res = await fetch(
        `${getBorealisApiBase()}/borealis/search?q=${encodeURIComponent(q.trim())}&category=${cat}&limit=15&external=true`,
        { credentials: "include" }
      )
      if (!res.ok) throw new Error("Search failed")
      const data = (await res.json()) as { results?: SearchHit[] }
      setResults(data.results ?? [])
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to search Borealis")
    } finally {
      setSearching(false)
    }
  }

  const handleSelect = async (hit: SearchHit) => {
    setSavingId(hit.id)
    try {
      await borealisLibraryClient.fixItemMatch(libraryId, itemId, {
        mediaType,
        mediaId: hit.id,
        lockMatch: true,
      })
      toast.success(`Matched to "${hit.titlePrimary}"`)
      onOpenChange(false)
      onMatched()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save match")
    } finally {
      setSavingId(null)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Fix Borealis Match</DialogTitle>
          <DialogDescription>
            Search Borealis {mediaType.toLowerCase()} records and lock this folder to the exact entry.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <IconSearch className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title..." className="pl-8" />
          </div>
          <Button type="submit" disabled={searching}>
            {searching ? <Spinner className="size-4" /> : "Search"}
          </Button>
        </form>

        <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
          {results.map((hit) => {
            const yr = hit.seasonYear ?? hit.firstAiredYear ?? hit.releaseDateYear
            return (
              <div
                key={hit.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border p-2 hover:bg-accent/50"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {hit.coverImage ? (
                    <img src={hit.coverImage} alt={hit.titlePrimary} className="h-12 w-9 rounded object-cover" />
                  ) : (
                    <div className="h-12 w-9 rounded bg-muted" />
                  )}
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">{hit.titlePrimary}</div>
                    <div className="text-xs text-muted-foreground">
                      ID #{hit.id} {yr ? `· ${yr}` : ""}
                    </div>
                  </div>
                </div>
                <Button disabled={savingId !== null} onClick={() => void handleSelect(hit)}>
                  {savingId === hit.id ? <Spinner className="size-3.5" /> : "Select"}
                </Button>
              </div>
            )
          })}
        </div>
      </DialogContent>
    </Dialog>
  )
}
