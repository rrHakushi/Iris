"use client"

import React, { useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { Badge, Button, Card, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, Input, Label, Spinner, formatMediaTime, toast } from "@NamelessLiberty/hephaestus"
import { IconArrowLeft, IconFolder, IconFolderPlus, IconPencil, IconPlayerPlay, IconRefresh, IconSearch, IconTrash, IconUpload } from "@NamelessLiberty/hephaestus/icons"
import { BorealisCard } from "../borealis-card"
import { BorealisCardGroup } from "../borealis-card-group"
import { borealisLibraryClient, type AccessibleLibrary, type ContinueWatchingItem, type LibraryGridItem } from "./library-client"

export interface LibraryViewProps {
  libraryId: string
}

export function LibraryView({ libraryId }: LibraryViewProps) {
  const [library, setLibrary] = useState<AccessibleLibrary | null>(null)
  const [items, setItems] = useState<LibraryGridItem[]>([])
  const [continueItems, setContinueItems] = useState<ContinueWatchingItem[]>([])
  const [query, setQuery] = useState("")
  const [sort, setSort] = useState<"title" | "recent" | "year">("title")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [uploadFolder, setUploadFolder] = useState("")
  const [uploadFiles, setUploadFiles] = useState<File[]>([])
  const [uploading, setUploading] = useState(false)
  const [activeFolder, setActiveFolder] = useState<string | null>(null)
  const [customFolders, setCustomFolders] = useState<string[]>([])
  const [editMode, setEditMode] = useState(false)
  const [draggedItemId, setDraggedItemId] = useState<string | null>(null)
  const [dragOverTarget, setDragOverTarget] = useState<string | null>(null)
  const [folderModal, setFolderModal] = useState<{
    open: boolean
    itemIds: string[]
    name: string
  }>({ open: false, itemIds: [], name: "" })
  const [uploadProgress, setUploadProgress] = useState<{
    fileIndex: number
    totalFiles: number
    fileName: string
    percent: number
    loadedMb: string
    totalMb: string
  } | null>(null)

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault()
    if (uploadFiles.length === 0) return
    setUploading(true)
    try {
      for (let i = 0; i < uploadFiles.length; i++) {
        const file = uploadFiles[i]!
        setUploadProgress({
          fileIndex: i + 1,
          totalFiles: uploadFiles.length,
          fileName: file.name,
          percent: 0,
          loadedMb: "0.0",
          totalMb: (file.size / (1024 * 1024)).toFixed(1),
        })
        await borealisLibraryClient.uploadFile(libraryId, file, uploadFolder, (p) => {
          setUploadProgress({
            fileIndex: i + 1,
            totalFiles: uploadFiles.length,
            fileName: file.name,
            percent: p.percent,
            loadedMb: (p.loaded / (1024 * 1024)).toFixed(1),
            totalMb: (p.total / (1024 * 1024)).toFixed(1),
          })
        })
      }
      toast.success(`Uploaded ${uploadFiles.length} file(s) to RustFS and queued scan`)
      setUploadOpen(false)
      setUploadFiles([])
      setUploadFolder("")
      setUploadProgress(null)
      await load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed")
    } finally {
      setUploading(false)
      setUploadProgress(null)
    }
  }

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [res, cw] = await Promise.all([borealisLibraryClient.getLibraryItems(libraryId, { q: query || undefined, sort }), borealisLibraryClient.getContinueWatching().catch(() => [])])
      setLibrary(res.library)
      setItems(res.items)
      setContinueItems(cw.filter((c) => c.libraryId === libraryId))
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load library")
    } finally {
      setLoading(false)
    }
  }, [libraryId, query, sort])

  useEffect(() => {
    void load()
  }, [load])

  const folders = useMemo(() => {
    const map = new Map<string, LibraryGridItem[]>()
    for (const f of customFolders) {
      if (!map.has(f)) map.set(f, [])
    }
    for (const it of items) {
      if (it.folder) {
        const list = map.get(it.folder) ?? []
        list.push(it)
        map.set(it.folder, list)
      }
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  }, [items, customFolders])

  const visibleItems = useMemo(() => {
    if (query.trim()) return items
    if (activeFolder !== null) return items.filter((i) => i.folder === activeFolder)
    return items.filter((i) => !i.folder)
  }, [items, query, activeFolder])

  const handleMoveToFolder = async (itemIds: string[], folder: string | null) => {
    try {
      for (const id of itemIds) {
        await borealisLibraryClient.moveItemToFolder(libraryId, id, folder)
      }
      toast.success(folder ? `Moved to "${folder}"` : "Moved to root")
      await load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to move item")
    }
  }

  const handleDeleteItem = async (item: LibraryGridItem) => {
    try {
      await borealisLibraryClient.deleteItem(libraryId, item.id)
      toast.success(`Deleted "${item.title}"`)
      await load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete item")
    }
  }

  return (
    <div className="gap-8 px-5 py-6 md:px-8 flex w-full flex-col">
      {/* Header */}
      <div className="gap-4 pb-4 flex flex-wrap items-center justify-between border-b border-border/60">
        <div className="gap-3 flex items-center">
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{library?.name ?? "Media Library"}</h1>
          {library && <Badge variant="secondary">{library.type}</Badge>}
          <span className="text-xs text-muted-foreground">{items.length} items</span>
          {library?.scanStatus === "SCANNING" && (
            <Badge variant="outline" className="gap-1.5">
              <Spinner className="size-3" /> Scanning...
            </Badge>
          )}
        </div>

        <div className="gap-2 flex flex-wrap items-center">
          <div className="w-56 sm:w-72 relative">
            <IconSearch className="left-2.5 top-2.5 size-4 text-muted-foreground pointer-events-none absolute" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search library..." className="pl-8" />
          </div>

          <div className="gap-1 bg-card/50 p-0.5 flex items-center rounded-lg border border-border">
            {(["title", "recent", "year"] as const).map((s) => (
              <Button key={s} variant={sort === s ? "secondary" : "ghost"} onClick={() => setSort(s)} className="h-7 px-2.5 text-xs capitalize">
                {s}
              </Button>
            ))}
          </div>

          <Button variant={editMode ? "primary" : "outline"} onClick={() => setEditMode((v) => !v)} title="Edit Mode">
            <IconPencil className="mr-1.5 size-4" />
            {editMode ? "Done" : "Edit"}
          </Button>

          {editMode && (
            <Button variant="outline" onClick={() => setFolderModal({ open: true, itemIds: [], name: "" })}>
              <IconFolderPlus className="mr-1.5 size-4" />
              New Folder
            </Button>
          )}

          <Button
            variant="primary"
            onClick={() => {
              if (activeFolder) setUploadFolder(activeFolder)
              setUploadOpen(true)
            }}
          >
            <IconUpload className="mr-1.5 size-4" />
            Upload
          </Button>

          <Button variant="outline" onClick={() => void load()} title="Refresh">
            <IconRefresh className="size-4" />
          </Button>
        </div>
      </div>

      {/* Continue Watching Rail (hidden for Book libraries) */}
      {continueItems.length > 0 && !query && library?.type !== "BOOK" && (
        <section className="space-y-3">
          <h2 className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">Continue Watching</h2>
          <div className="gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 grid grid-cols-1">
            {continueItems.map((cw) => {
              const pct = cw.durationSec > 0 ? Math.min(100, (cw.positionSec / cw.durationSec) * 100) : 0
              const remaining = cw.durationSec > cw.positionSec ? cw.durationSec - cw.positionSec : 0
              return (
                <Link key={cw.fileId} href={`/borealis/watch/${cw.fileId}`} className="group rounded-xl bg-card hover:border-primary/60 relative flex flex-col overflow-hidden border border-border/80 transition hover:shadow-lg">
                  <div className="aspect-video bg-muted relative w-full overflow-hidden">
                    {cw.bannerImage || cw.coverImage ? <img src={cw.bannerImage || cw.coverImage || ""} alt={cw.title} className="size-full object-cover transition-transform duration-300 group-hover:scale-105" /> : null}
                    <div className="inset-0 bg-black/40 absolute flex items-center justify-center opacity-0 transition-opacity group-hover:opacity-100">
                      <div className="size-11 bg-primary text-primary-foreground shadow-xl flex items-center justify-center rounded-full">
                        <IconPlayerPlay className="size-5" />
                      </div>
                    </div>
                    {remaining > 0 && <span className="bottom-2 right-2 rounded bg-black/75 px-1.5 py-0.5 text-white absolute font-mono text-[10px]">-{formatMediaTime(remaining)}</span>}
                  </div>
                  <div className="h-1 bg-muted w-full">
                    <div className="bg-primary h-full" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="gap-2 p-3 flex items-center justify-between">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{cw.title}</div>
                      {cw.episodeNumber !== null && cw.episodeNumber !== undefined && (
                        <div className="text-xs text-muted-foreground truncate">
                          S{String(cw.seasonNumber ?? 1).padStart(2, "0")}E{String(cw.episodeNumber).padStart(2, "0")}
                          {cw.episodeTitle ? ` · ${cw.episodeTitle}` : ""}
                        </div>
                      )}
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        </section>
      )}

      {/* Folder Breadcrumb & Root Dropzone */}
      {activeFolder !== null && !query && (
        <div className="gap-3 rounded-xl bg-card/50 px-4 py-2.5 flex flex-wrap items-center justify-between border border-border/60">
          <div className="gap-2 flex items-center">
            <Button variant="ghost" onClick={() => setActiveFolder(null)}>
              <IconArrowLeft className="mr-1.5 size-4" />
              Back
            </Button>
            <IconFolder className="size-4 text-primary" />
            <span className="text-sm font-semibold">{activeFolder}</span>
          </div>

          {editMode && (
            <div
              onDragOver={(e) => {
                e.preventDefault()
                setDragOverTarget("__root__")
              }}
              onDragLeave={() => setDragOverTarget(null)}
              onDrop={(e) => {
                e.preventDefault()
                setDragOverTarget(null)
                if (draggedItemId) {
                  void handleMoveToFolder([draggedItemId], null)
                  setDraggedItemId(null)
                }
              }}
              className={`px-4 py-1.5 text-xs rounded-lg border border-dashed transition ${dragOverTarget === "__root__" ? "border-primary bg-primary/15 text-primary" : "text-muted-foreground border-border"}`}
            >
              Drop here to move out of folder
            </div>
          )}
        </div>
      )}

      {/* Main Poster Grid */}
      {loading ? (
        <div className="h-64 flex items-center justify-center">
          <Spinner className="size-6" />
        </div>
      ) : error ? (
        <Card className="p-6 text-sm text-destructive text-center">{error}</Card>
      ) : items.length === 0 && folders.length === 0 ? (
        <Card className="p-12 text-sm text-muted-foreground text-center">No items found in this library yet. Click Upload to add files to this library&apos;s RustFS bucket.</Card>
      ) : (
        <div className="gap-6 flex flex-col">
          {/* Folders Grid */}
          {activeFolder === null && !query && folders.length > 0 && (
            <BorealisCardGroup title="Folders" grid minColumnWidth="11rem" gap="m">
              {folders.map(([folderName, folderItems]) => {
                const previews = folderItems.slice(0, 4)
                const isOver = dragOverTarget === `folder:${folderName}`
                return (
                  <div
                    key={folderName}
                    onClick={() => setActiveFolder(folderName)}
                    onDragOver={(e) => {
                      if (!editMode || !draggedItemId) return
                      e.preventDefault()
                      setDragOverTarget(`folder:${folderName}`)
                    }}
                    onDragLeave={() => setDragOverTarget(null)}
                    onDrop={(e) => {
                      if (!editMode || !draggedItemId) return
                      e.preventDefault()
                      setDragOverTarget(null)
                      void handleMoveToFolder([draggedItemId], folderName)
                      setDraggedItemId(null)
                    }}
                    className={`group rounded-xl bg-card cursor-pointer overflow-hidden border transition ${isOver ? "border-primary ring-primary/40 ring-2" : "hover:border-primary/50 border-border/60"}`}
                  >
                    <div className="gap-0.5 bg-muted/60 grid aspect-[2/3] w-full grid-cols-2 grid-rows-2">
                      {previews.length > 0 ? (
                        previews.map((p) =>
                          p.coverImage ? (
                            <img key={p.id} src={p.coverImage} alt={p.title} className="size-full object-cover" />
                          ) : (
                            <div key={p.id} className="bg-muted flex size-full items-center justify-center">
                              <IconFolder className="size-5 text-muted-foreground/50" />
                            </div>
                          )
                        )
                      ) : (
                        <div className="col-span-2 row-span-2 flex items-center justify-center">
                          <IconFolder className="size-10 text-muted-foreground/50" />
                        </div>
                      )}
                    </div>
                    <div className="gap-2 px-2.5 py-2 flex items-center justify-between">
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate font-mono text-foreground">{folderName}</div>
                        <div className="text-muted-foreground text-[10px]">{folderItems.length} item(s)</div>
                      </div>
                      <IconFolder className="size-4 text-primary shrink-0" />
                    </div>
                  </div>
                )
              })}
            </BorealisCardGroup>
          )}

          {/* Items Grid */}
          {visibleItems.length > 0 && (
            <BorealisCardGroup title={activeFolder ? activeFolder : library?.type === "BOOK" ? "All Books" : "All Titles"} grid minColumnWidth="11rem" gap="m">
              {visibleItems.map((item) => {
                const isOverItem = dragOverTarget === `item:${item.id}` && draggedItemId !== item.id
                const wrapEdit = (cardNode: React.ReactNode) => (
                  <div
                    key={item.id}
                    draggable={editMode}
                    onDragStart={(e) => {
                      if (!editMode) return
                      setDraggedItemId(item.id)
                      e.dataTransfer.effectAllowed = "move"
                    }}
                    onDragEnd={() => {
                      setDraggedItemId(null)
                      setDragOverTarget(null)
                    }}
                    onDragOver={(e) => {
                      if (!editMode || !draggedItemId || draggedItemId === item.id) return
                      e.preventDefault()
                      setDragOverTarget(`item:${item.id}`)
                    }}
                    onDragLeave={() => setDragOverTarget(null)}
                    onDrop={(e) => {
                      if (!editMode || !draggedItemId || draggedItemId === item.id) return
                      e.preventDefault()
                      setDragOverTarget(null)
                      const sourceId = draggedItemId
                      setDraggedItemId(null)
                      setFolderModal({
                        open: true,
                        itemIds: [sourceId, item.id],
                        name: item.title.replace(/\s*Vol\.\s*\d+.*$/i, "").trim() || "New Folder",
                      })
                    }}
                    className={`relative transition ${editMode ? "cursor-grab active:cursor-grabbing" : ""} ${isOverItem ? "rounded-xl ring-primary ring-2" : ""}`}
                  >
                    {editMode && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          void handleDeleteItem(item)
                        }}
                        title="Delete file"
                        className="right-2 top-2 size-7 bg-destructive text-destructive-foreground hover:bg-destructive/90 absolute z-30 inline-flex items-center justify-center rounded-full shadow-md"
                      >
                        <IconTrash className="size-3.5" />
                      </button>
                    )}
                    {cardNode}
                  </div>
                )

                if (item.mediaType === "BOOK") {
                  const readerHref = editMode ? "#" : item.firstFileId ? `/borealis/watch/${item.firstFileId}` : `/borealis/library/${libraryId}/${item.id}`
                  const author = item.bookMeta?.author ?? item.titleSecondary ?? "Unknown Author"
                  const totalPages = item.bookMeta?.totalPages
                  const totalChapters = item.bookMeta?.totalChapters
                  const currentChapter = item.bookMeta?.currentChapter ?? 0
                  const progressPct = item.bookMeta?.progressPct ?? 0

                  return wrapEdit(
                    <div className="gap-1.5 flex flex-col">
                      <BorealisCard
                        type="book"
                        href={readerHref}
                        showBadges={false}
                        showExtras={false}
                        showProgress={false}
                        showHoverCard={!editMode}
                        progress={{
                          current: currentChapter,
                          max: totalChapters ?? undefined,
                          unit: "Ch",
                        }}
                        data={{
                          id: item.borealisId ?? item.id,
                          titlePrimary: item.title,
                          titleSecondary: author,
                          coverImage: item.coverImage ?? undefined,
                          bannerImage: item.bannerImage ?? undefined,
                          description: item.description ?? undefined,
                          pageCount: totalPages ?? undefined,
                          chapterCount: totalChapters ?? undefined,
                          chaptersProgress: currentChapter,
                          progress: item.bookMeta?.currentPage ?? 0,
                          listStatus: progressPct >= 90 ? "COMPLETED" : progressPct > 0 ? "IN_PROGRESS" : undefined,
                          authors: author ? [author] : undefined,
                        }}
                      />
                      {progressPct > 0 && (
                        <div className="space-y-1 px-1">
                          <div className="h-1 bg-muted w-full overflow-hidden rounded-full">
                            <div className="bg-primary h-full rounded-full" style={{ width: `${progressPct}%` }} />
                          </div>
                          <div className="text-muted-foreground flex items-center justify-between font-mono text-[10px]">
                            <span>{progressPct}%</span>
                            {currentChapter > 0 && (
                              <span>
                                Ch {currentChapter}
                                {totalChapters ? `/${totalChapters}` : ""}
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )
                }

                const cardType = item.mediaType === "ANIME" ? "anime" : item.mediaType === "TV" ? "tv" : "movie"
                const borealisHref = editMode
                  ? "#"
                  : item.borealisId
                    ? item.mediaType === "ANIME"
                      ? `/borealis/anime/${item.borealisId}`
                      : item.mediaType === "TV"
                        ? `/borealis/tv/${item.borealisId}`
                        : `/borealis/movies/${item.borealisId}`
                    : `/borealis/library/${libraryId}/${item.id}`

                return wrapEdit(
                  <BorealisCard
                    type={cardType}
                    href={borealisHref}
                    showHoverCard={!editMode}
                    data={{
                      id: item.borealisId ?? item.id,
                      titlePrimary: item.title,
                      titleSecondary: item.titleSecondary ?? undefined,
                      titleNative: item.titleNative ?? undefined,
                      coverImage: item.coverImage ?? undefined,
                      bannerImage: item.bannerImage ?? undefined,
                      description: item.description ?? undefined,
                      status: item.status ?? undefined,
                      format: item.format ?? undefined,
                      averageScore: item.averageScore ?? undefined,
                      episodeCount: item.episodeCount ?? undefined,
                      runtime: item.runtime ?? undefined,
                      genres: item.genres ?? [],
                      releaseDateYear: item.year ?? undefined,
                      seasonYear: item.year ?? undefined,
                      firstAiredYear: item.year ?? undefined,
                    }}
                  />
                )
              })}
            </BorealisCardGroup>
          )}
        </div>
      )}

      {/* Create / Group Folder Dialog */}
      <Dialog open={folderModal.open} onOpenChange={(open) => setFolderModal((prev) => ({ ...prev, open }))}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{folderModal.itemIds.length > 0 ? "Group into Folder" : "Create Folder"}</DialogTitle>
            <DialogDescription>Enter a folder name to organize these items.</DialogDescription>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              const targetName = folderModal.name.trim()
              if (!targetName) return
              if (folderModal.itemIds.length > 0) {
                await handleMoveToFolder(folderModal.itemIds, targetName)
              } else {
                setCustomFolders((prev) => (prev.includes(targetName) ? prev : [...prev, targetName]))
                toast.success(`Folder "${targetName}" ready — drag items onto it`)
              }
              setFolderModal({ open: false, itemIds: [], name: "" })
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="new-folder-name">Folder Name</Label>
              <Input id="new-folder-name" value={folderModal.name} onChange={(e) => setFolderModal((prev) => ({ ...prev, name: e.target.value }))} placeholder="86" required />
            </div>
            <div className="gap-2 flex justify-end">
              <Button type="button" variant="outline" onClick={() => setFolderModal({ open: false, itemIds: [], name: "" })}>
                Cancel
              </Button>
              <Button type="submit">Save Folder</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Upload to RustFS Dialog */}
      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Upload to {library?.name ?? "Library"}</DialogTitle>
            <DialogDescription>{library?.type === "BOOK" ? "Upload .epub or .pdf files to this library's private RustFS bucket." : "Upload video or subtitle files to this library's private RustFS bucket."}</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUpload} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="upload-folder">Folder / Series Prefix (optional)</Label>
              <Input id="upload-folder" value={uploadFolder} onChange={(e) => setUploadFolder(e.target.value)} placeholder={library?.type === "BOOK" ? "Dune (1965)" : "Iron Man (2008)"} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="upload-files">Files</Label>
              <input
                id="upload-files"
                type="file"
                multiple
                accept={library?.type === "BOOK" ? ".epub,.pdf" : ".mp4,.mkv,.m4v,.webm,.mov,.avi,.ts,.m2ts,.srt,.vtt,.ass,.ssa"}
                onChange={(e) => setUploadFiles(Array.from(e.target.files ?? []))}
                className="border-input px-3 py-2 text-xs file:mr-3 file:rounded file:bg-primary file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-primary-foreground block w-full cursor-pointer rounded-md border bg-background file:border-0"
                required
              />
              {uploadFiles.length > 0 && !uploadProgress && <div className="text-xs text-muted-foreground">{uploadFiles.length} file(s) selected</div>}
              {uploadProgress && (
                <div className="space-y-1.5 bg-muted/30 p-2.5 rounded-md border border-border/60">
                  <div className="gap-2 text-xs flex items-center justify-between">
                    <span className="font-medium truncate">
                      [{uploadProgress.fileIndex}/{uploadProgress.totalFiles}] {uploadProgress.fileName}
                    </span>
                    <span className="text-muted-foreground shrink-0 font-mono text-[11px]">
                      {uploadProgress.loadedMb} / {uploadProgress.totalMb} MB ({uploadProgress.percent === 100 ? "100% · Saving to RustFS..." : `${uploadProgress.percent}%`})
                    </span>
                  </div>
                  <div className="h-2 bg-muted w-full overflow-hidden rounded-full">
                    <div className="bg-primary h-full rounded-full transition-[width] duration-150" style={{ width: `${uploadProgress.percent}%` }} />
                  </div>
                </div>
              )}
            </div>

            <div className="gap-2 flex justify-end">
              <Button type="button" variant="outline" onClick={() => setUploadOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={uploading || uploadFiles.length === 0}>
                {uploading ? "Uploading..." : "Upload"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
