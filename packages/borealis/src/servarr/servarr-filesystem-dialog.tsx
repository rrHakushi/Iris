"use client"

import React, { useEffect, useState, useCallback } from "react"
import { Dialog, DialogHeader, DialogTitle, DialogFooter } from "@NamelessLiberty/hephaestus"
import { Button } from "@NamelessLiberty/hephaestus"
import { Input } from "@NamelessLiberty/hephaestus"
import { ScrollContainer } from "@NamelessLiberty/hephaestus"
import { Spinner } from "@NamelessLiberty/hephaestus"
import { IconArrowUp, IconCheck, IconFile, IconFolder, IconRefresh } from "@NamelessLiberty/hephaestus/icons"
import { servarrRequest, type ServarrApp } from "./servarr-client"
import { useTranslations } from "next-intl"

interface FilesystemEntry {
  type: "folder" | "file" | "drive"
  name: string
  path: string
  size?: number
}

export interface ServarrFilesystemDialogProps {
  isOpen: boolean
  onClose: () => void
  app: ServarrApp
  initialPath?: string
  includeFiles?: boolean
  title?: string
  onSelect: (path: string) => void
}

export function ServarrFilesystemDialog({ isOpen, onClose, app, initialPath = "", includeFiles = false, title = "Browse Server Filesystem", onSelect }: ServarrFilesystemDialogProps) {
  const t = useTranslations("borealis.servarr")
  const [currentPath, setCurrentPath] = useState(initialPath)
  const [parentPath, setParentPath] = useState<string | null>(null)
  const [directories, setDirectories] = useState<FilesystemEntry[]>([])
  const [files, setFiles] = useState<FilesystemEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadPath = useCallback(
    async (targetPath: string) => {
      setLoading(true)
      setError(null)
      try {
        const qs = new URLSearchParams()
        if (targetPath) qs.set("path", targetPath)
        if (includeFiles) qs.set("includeFiles", "true")
        qs.set("allowFoldersWithoutTrailingSlashes", "true")
        const res = await servarrRequest<{
          parent?: string | null
          directories?: FilesystemEntry[]
          files?: FilesystemEntry[]
        }>(app, `filesystem?${qs.toString()}`)

        if (!res.success || !res.data) {
          setError(res.message || "Failed to browse server path")
          return
        }
        setParentPath(res.data.parent ?? null)
        setDirectories(res.data.directories ?? [])
        setFiles(res.data.files ?? [])
      } catch (err: any) {
        setError(err?.message || "Failed to browse filesystem")
      } finally {
        setLoading(false)
      }
    },
    [app, includeFiles]
  )

  useEffect(() => {
    if (isOpen) {
      setCurrentPath(initialPath)
      void loadPath(initialPath)
    }
  }, [isOpen, initialPath, loadPath])

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()} className="max-w-xl border-zinc-800 bg-zinc-950 p-6 text-zinc-100">
      <DialogHeader>
        <DialogTitle className="gap-2 flex items-center text-start">
          <IconFolder className="size-5 text-zinc-400" />
          <span>{title}</span>
        </DialogTitle>
      </DialogHeader>

      <div className="space-y-3">
        <div className="gap-2 flex items-center">
          <Button
            variant="outline"
            size="s"
            disabled={loading || parentPath === null}
            onClick={() => {
              const next = parentPath ?? ""
              setCurrentPath(next)
              void loadPath(next)
            }}
            aria-label={t("parentFolder")}
          >
            <IconArrowUp className="size-4" />
          </Button>
          <Input
            value={currentPath}
            onChange={(e) => setCurrentPath(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void loadPath(currentPath)
            }}
            placeholder="/path/to/folder"
            className="border-zinc-800 bg-zinc-900 flex-1"
          />
          <Button variant="outline" size="s" disabled={loading} onClick={() => void loadPath(currentPath)} aria-label={t("refreshPath")}>
            <IconRefresh className="size-4" />
          </Button>
        </div>

        {error && <div className="border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300 rounded-lg border">{error}</div>}

        <ScrollContainer className="h-72 rounded-xl border-zinc-800 bg-zinc-900/60 p-2 border">
          {loading ? (
            <div className="h-60 flex items-center justify-center">
              <Spinner className="size-6" />
            </div>
          ) : (
            <div className="space-y-1">
              {directories.map((dir) => (
                <button
                  key={dir.path}
                  type="button"
                  onClick={() => {
                    setCurrentPath(dir.path)
                    void loadPath(dir.path)
                  }}
                  className="gap-2.5 px-2.5 py-2 text-sm text-zinc-200 hover:bg-zinc-800 flex w-full cursor-pointer items-center rounded-lg text-start transition-colors"
                >
                  <IconFolder className="size-4 text-amber-400 shrink-0" />
                  <span className="truncate">{dir.name || dir.path}</span>
                </button>
              ))}

              {includeFiles &&
                files.map((file) => (
                  <button
                    key={file.path}
                    type="button"
                    onClick={() => {
                      setCurrentPath(file.path)
                      onSelect(file.path)
                      onClose()
                    }}
                    className="gap-2.5 px-2.5 py-2 text-sm text-zinc-300 hover:bg-zinc-800 flex w-full cursor-pointer items-center rounded-lg text-start transition-colors"
                  >
                    <IconFile className="size-4 text-zinc-400 shrink-0" />
                    <span className="truncate">{file.name}</span>
                  </button>
                ))}

              {directories.length === 0 && (!includeFiles || files.length === 0) && <p className="py-10 text-xs text-zinc-500 text-center">{t("emptyDirectory")}</p>}
            </div>
          )}
        </ScrollContainer>
      </div>

      <DialogFooter className="gap-2">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button
          onClick={() => {
            if (currentPath) {
              onSelect(currentPath)
              onClose()
            }
          }}
          disabled={!currentPath}
          className="gap-1.5"
        >
          <IconCheck className="size-4" />
          Select Path
        </Button>
      </DialogFooter>
    </Dialog>
  )
}
