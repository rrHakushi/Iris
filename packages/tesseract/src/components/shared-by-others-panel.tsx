"use client"

import React, { useMemo, useState } from "react"
import { useTranslations } from "next-intl"
import {
  IconAlertTriangle,
  IconCheck,
  IconChevronDown,
  IconChevronRight,
  IconClipboardText,
  IconCopy,
  IconDevices,
  IconDownload,
  IconExternalLink,
  IconFile,
  IconFolder,
  IconFolderDown,
  IconInfoCircle,
  IconLink,
  IconRefresh,
} from "@NamelessLiberty/hephaestus/icons"
import { toast } from "@NamelessLiberty/hephaestus"
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Badge,
  Button,
  Checkbox,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
  ScrollContainer,
  cn,
} from "@NamelessLiberty/hephaestus"
import { useTesseract } from "@NamelessLiberty/tesseract/context/tesseract-context"
import { copyTextToClipboard, formatBytes } from "@NamelessLiberty/tesseract/lib/device-info"
import { supportsDirectoryPicker } from "@NamelessLiberty/tesseract/lib/download-writer"
import type { RemoteFolderItem, RemoteShelfItem } from "@NamelessLiberty/tesseract/lib/types"
import { DeviceTypeIcon } from "./device-icon"
import { TransferActivityBar } from "./transfer-activity-bar"

interface DownloadSelectionSpec {
  key: string
  peerId: string
  itemId: string
  fileId?: string
  name: string
  size: number
}

function makeSelectionKey(peerId: string, id: string) {
  return `${peerId}::${id}`
}

export function SharedByOthersPanel() {
  const t = useTranslations("tesseract")
  const { isAuthenticated, currentUserId, filteredPeers, myDevicesOnly, setMyDevicesOnly, peerDiagnostics, remoteShelves, retryPeerConnection, pullItemsFromPeer, transfers } = useTesseract()

  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set())
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set())
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [dirPickerSupported] = useState(() => supportsDirectoryPicker())

  const selectionMap = useMemo(() => {
    const map = new Map<string, DownloadSelectionSpec>()
    for (const peer of filteredPeers) {
      const items = remoteShelves[peer.peerId] || []
      for (const item of items) {
        if (item.kind === "file") {
          const key = makeSelectionKey(peer.peerId, item.id)
          map.set(key, {
            key,
            peerId: peer.peerId,
            itemId: item.id,
            fileId: item.id,
            name: item.name,
            size: item.size,
          })
        } else if (item.kind === "folder") {
          for (const entry of item.files) {
            const key = makeSelectionKey(peer.peerId, entry.id)
            map.set(key, {
              key,
              peerId: peer.peerId,
              itemId: item.id,
              fileId: entry.id,
              name: entry.name,
              size: entry.size,
            })
          }
        }
      }
    }
    return map
  }, [filteredPeers, remoteShelves])

  const selectedSpecs = useMemo(() => {
    const list: DownloadSelectionSpec[] = []
    for (const key of selectedKeys) {
      const spec = selectionMap.get(key)
      if (spec) list.push(spec)
    }
    return list
  }, [selectedKeys, selectionMap])

  const toggleKey = (key: string, next: boolean) => {
    setSelectedKeys((prev) => {
      const copy = new Set(prev)
      if (next) copy.add(key)
      else copy.delete(key)
      return copy
    })
  }

  const toggleFolderWhole = (peerId: string, folder: RemoteFolderItem, next: boolean) => {
    setSelectedKeys((prev) => {
      const copy = new Set(prev)
      for (const entry of folder.files) {
        const key = makeSelectionKey(peerId, entry.id)
        if (next) copy.add(key)
        else copy.delete(key)
      }
      return copy
    })
  }

  const getFolderSelectionState = (peerId: string, folder: RemoteFolderItem) => {
    if (folder.files.length === 0) {
      return { allSelected: false, indeterminate: false }
    }
    let count = 0
    for (const entry of folder.files) {
      if (selectedKeys.has(makeSelectionKey(peerId, entry.id))) count += 1
    }
    return {
      allSelected: count === folder.files.length,
      indeterminate: count > 0 && count < folder.files.length,
    }
  }

  const getPeerSelectableKeys = (peerId: string): string[] => {
    const items = remoteShelves[peerId] || []
    const keys: string[] = []
    for (const item of items) {
      if (item.kind === "file") {
        keys.push(makeSelectionKey(peerId, item.id))
      } else if (item.kind === "folder") {
        for (const entry of item.files) {
          keys.push(makeSelectionKey(peerId, entry.id))
        }
      }
    }
    return keys
  }

  const getPeerSelectionState = (peerId: string) => {
    const keys = getPeerSelectableKeys(peerId)
    if (keys.length === 0) {
      return { total: 0, allSelected: false, indeterminate: false }
    }
    let count = 0
    for (const key of keys) {
      if (selectedKeys.has(key)) count += 1
    }
    return {
      total: keys.length,
      allSelected: count === keys.length,
      indeterminate: count > 0 && count < keys.length,
    }
  }

  const togglePeerAll = (peerId: string, next: boolean) => {
    const keys = getPeerSelectableKeys(peerId)
    if (keys.length === 0) return
    setSelectedKeys((prev) => {
      const copy = new Set(prev)
      for (const key of keys) {
        if (next) copy.add(key)
        else copy.delete(key)
      }
      return copy
    })
  }

  const handleCopyText = async (id: string, text: string) => {
    const ok = await copyTextToClipboard(text)
    if (ok) {
      setCopiedId(id)
      toast.success(t("toasts.copiedToClipboard"))
      setTimeout(() => {
        setCopiedId((curr) => (curr === id ? null : curr))
      }, 2_000)
    }
  }

  const handleDownloadSelected = async (saveMode: "auto" | "directory" = "auto") => {
    if (selectedSpecs.length === 0) return

    const byPeer = new Map<string, DownloadSelectionSpec[]>()
    for (const spec of selectedSpecs) {
      const group = byPeer.get(spec.peerId) || []
      group.push(spec)
      byPeer.set(spec.peerId, group)
    }

    for (const [peerId, specs] of byPeer) {
      const totalBytes = specs.reduce((acc, s) => acc + s.size, 0)
      const fileIds = specs.map((s) => s.fileId!).filter(Boolean)
      const itemIds = Array.from(new Set(specs.map((s) => s.itemId)))
      const summaryName = specs.length === 1 ? specs[0]!.name : `tesseract-selected-${specs.length}-files`

      await pullItemsFromPeer({
        peerId,
        itemIds,
        fileIds,
        saveMode: saveMode === "directory" ? "directory" : specs.length > 1 ? "zip" : "auto",
        summaryName,
        fileCount: specs.length,
        totalBytes,
        singleFileName: specs.length === 1 ? specs[0]!.name : undefined,
      })
    }

    setSelectedKeys(new Set())
  }

  const handleDownloadFolder = async (peerId: string, folder: RemoteFolderItem, saveMode: "zip" | "directory") => {
    await pullItemsFromPeer({
      peerId,
      itemIds: [folder.id],
      saveMode,
      summaryName: folder.name,
      fileCount: folder.fileCount,
      totalBytes: folder.totalSize,
    })
  }

  const selectedTotalBytes = useMemo(() => selectedSpecs.reduce((acc, s) => acc + s.size, 0), [selectedSpecs])

  return (
    <section className="min-h-0 rounded-2xl p-4 shadow-xs flex flex-1 flex-col border border-border/70 bg-(--surface)/50">
      {/* Available Files Header */}
      <div className="mb-3 gap-2 flex flex-wrap items-center justify-between">
        <div className="gap-2 flex flex-wrap items-center">
          <h2 className="text-base font-semibold text-foreground">{t("sharedByOthers.shelfTitle")}</h2>
        </div>

        <div className="gap-1.5 flex flex-wrap items-center">
          {isAuthenticated && (
            <Button type="button" variant={myDevicesOnly ? "primary" : "outline"} onClick={() => setMyDevicesOnly(!myDevicesOnly)}>
              <IconDevices data-icon="inline-start" className="size-3.5" />
              <span>{t("header.myDevicesFilter")}</span>
            </Button>
          )}
        </div>
      </div>

      {/* Multi-selection batch bar */}
      {selectedSpecs.length > 0 && (
        <div className="mb-3 gap-2 rounded-xl border-lime-500/30 bg-lime-500/10 px-3 py-2 flex flex-wrap items-center justify-between border">
          <span className="text-xs font-medium text-foreground">
            {t("sharedByOthers.selectedSummary", {
              count: selectedSpecs.length,
              size: formatBytes(selectedTotalBytes),
            })}
          </span>
          <div className="gap-1.5 flex flex-wrap items-center">
            <Button type="button" onClick={() => void handleDownloadSelected("auto")}>
              <IconDownload data-icon="inline-start" className="size-3.5" />
              <span>{t("sharedByOthers.downloadSelected")}</span>
            </Button>
            {isAuthenticated && dirPickerSupported && (
              <Button type="button" variant="outline" onClick={() => void handleDownloadSelected("directory")}>
                <IconFolderDown data-icon="inline-start" className="size-3.5" />
                <span>{t("sharedByOthers.saveToFolder")}</span>
              </Button>
            )}
            <Button type="button" variant="ghost" onClick={() => setSelectedKeys(new Set())}>
              {t("common.clear")}
            </Button>
          </div>
        </div>
      )}

      {/* Available Files & Peer Shelves */}
      <ScrollContainer className="pe-1 flex-1">
        {filteredPeers.length === 0 ? (
          <div className="min-h-60 rounded-2xl px-4 py-12 flex h-full flex-col items-center justify-center border border-dashed border-border/60 bg-(--accent)/15 text-center">
            <p className="text-xs font-medium text-foreground">{t("sharedByOthers.noPeersTitle")}</p>
            <p className="mt-1 max-w-sm text-[11px] text-(--color-grey-vibrant)">{t("sharedByOthers.noPeersHint")}</p>
          </div>
        ) : (
          <div className="gap-3 flex flex-col">
            {filteredPeers.map((peer) => {
              const items: RemoteShelfItem[] = remoteShelves[peer.peerId] || []
              const diag = peerDiagnostics[peer.peerId] ?? { state: "idle" }
              const isSameAccount = Boolean(currentUserId && peer.user?.id === currentUserId)
              const peerSel = getPeerSelectionState(peer.peerId)

              return (
                <div key={peer.peerId} className="rounded-xl p-3 border border-border/60 bg-background/60">
                  {/* Peer header row */}
                  <div className="mb-2.5 gap-2 pb-2 flex flex-wrap items-center justify-between border-b border-border/50">
                    <div className="min-w-0 gap-2 flex items-center">
                      {peerSel.total > 0 && <Checkbox checked={peerSel.allSelected} indeterminate={peerSel.indeterminate} onCheckedChange={(val) => togglePeerAll(peer.peerId, val)} aria-label={`Select all files from ${peer.alias}`} />}
                      <DeviceTypeIcon deviceType={peer.deviceType} className="size-4 shrink-0 text-(--color-grey-vibrant)" />
                      <span className="text-xs font-semibold truncate text-foreground">{peer.alias}</span>

                      {peer.user ? (
                        <Badge variant="secondary">
                          <Avatar className="size-3.5">
                            {peer.user.avatarUrl ? <AvatarImage src={peer.user.avatarUrl} alt={peer.user.displayName} /> : null}
                            <AvatarFallback className="text-[8px]">{peer.user.username.slice(0, 2).toUpperCase()}</AvatarFallback>
                          </Avatar>
                          <span>@{peer.user.username}</span>
                        </Badge>
                      ) : (
                        <Badge variant="outline">{t("sharedByOthers.guestBadge")}</Badge>
                      )}

                      {isSameAccount && <Badge variant="positive">{t("sharedByOthers.yourDeviceBadge")}</Badge>}
                    </div>

                    <div className="gap-2 flex items-center">
                      {diag.state === "connected" && (
                        <span className="gap-1 text-lime-600 dark:text-lime-400 inline-flex items-center text-[11px]">
                          <span className="size-1.5 bg-lime-500 rounded-full" />
                          <span>
                            {diag.candidateType
                              ? t("sharedByOthers.p2pConnectedType", {
                                  type: diag.candidateType,
                                })
                              : t("sharedByOthers.p2pConnected")}
                          </span>
                        </span>
                      )}

                      {(diag.state === "connecting" || diag.state === "idle") && (
                        <span className="gap-1 text-amber-600 dark:text-amber-400 inline-flex items-center text-[11px]">
                          <span className="size-1.5 animate-pulse bg-amber-500 rounded-full" />
                          <span>{t("sharedByOthers.p2pConnecting")}</span>
                        </span>
                      )}

                      {diag.state === "unreachable" && (
                        <div className="gap-1 text-rose-500 flex items-center text-[11px]">
                          <IconAlertTriangle className="size-3.5 shrink-0" />
                          <span>{t("sharedByOthers.p2pUnreachable")}</span>
                          <Button type="button" variant="ghost" onClick={() => retryPeerConnection(peer.peerId)}>
                            <IconRefresh className="size-3" />
                            <span>{t("common.retry")}</span>
                          </Button>
                          <Popover>
                            <PopoverTrigger iconOnly variant="ghost" aria-label={t("sharedByOthers.diagnosticsHelp")}>
                              <IconInfoCircle className="size-3.5" />
                            </PopoverTrigger>
                            <PopoverContent>
                              <PopoverHeader>
                                <PopoverTitle>{t("sharedByOthers.diagnosticsTitle")}</PopoverTitle>
                                <PopoverDescription>{diag.errorReason || t("sharedByOthers.diagnosticsHint")}</PopoverDescription>
                              </PopoverHeader>
                            </PopoverContent>
                          </Popover>
                        </div>
                      )}
                    </div>
                  </div>

                  {items.length === 0 ? (
                    <p className="py-2 text-center text-[11px] text-(--color-grey-vibrant)">{t("sharedByOthers.shelfEmpty")}</p>
                  ) : (
                    <ul className="gap-2 flex flex-col">
                      {items.map((item) => {
                        if (item.kind === "file") {
                          const key = makeSelectionKey(peer.peerId, item.id)
                          return (
                            <li key={item.id} className="gap-2 rounded-xl p-2.5 flex items-center justify-between border border-border/50 bg-(--surface)/70">
                              <div className="min-w-0 gap-2.5 flex flex-1 items-center">
                                <Checkbox checked={selectedKeys.has(key)} onCheckedChange={(val) => toggleKey(key, val)} aria-label={item.name} />
                                <IconFile className="size-4 shrink-0 text-(--color-grey-vibrant)" />
                                <div className="min-w-0">
                                  <p className="text-xs font-medium truncate text-foreground">{item.name}</p>
                                  <p className="text-[11px] text-(--color-grey-vibrant)">{formatBytes(item.size)}</p>
                                </div>
                              </div>

                              <Button
                                type="button"
                                variant="outline"
                                onClick={() =>
                                  void pullItemsFromPeer({
                                    peerId: peer.peerId,
                                    itemIds: [item.id],
                                    fileIds: [item.id],
                                    saveMode: "auto",
                                    summaryName: item.name,
                                    fileCount: 1,
                                    totalBytes: item.size,
                                    singleFileName: item.name,
                                  })
                                }
                              >
                                <IconDownload data-icon="inline-start" className="size-3.5" />
                                <span>{t("common.download")}</span>
                              </Button>
                            </li>
                          )
                        }

                        if (item.kind === "folder") {
                          const folderKey = makeSelectionKey(peer.peerId, item.id)
                          const isExpanded = expandedFolders.has(folderKey)
                          const { allSelected, indeterminate } = getFolderSelectionState(peer.peerId, item)

                          return (
                            <li key={item.id} className="rounded-xl p-2.5 border border-border/50 bg-(--surface)/70">
                              <Collapsible
                                open={isExpanded}
                                onOpenChange={(open) => {
                                  setExpandedFolders((prev) => {
                                    const next = new Set(prev)
                                    if (open) next.add(folderKey)
                                    else next.delete(folderKey)
                                    return next
                                  })
                                }}
                              >
                                <div className="gap-2 flex flex-wrap items-center justify-between">
                                  <div className="min-w-0 gap-2 flex flex-1 items-center">
                                    <Checkbox checked={allSelected} indeterminate={indeterminate} onCheckedChange={(val) => toggleFolderWhole(peer.peerId, item, val)} aria-label={item.name} />
                                    <CollapsibleTrigger className="min-w-0 gap-1.5 inline-flex items-center text-start">
                                      {isExpanded ? <IconChevronDown className="size-3.5 shrink-0 text-(--color-grey-vibrant)" /> : <IconChevronRight className="size-3.5 shrink-0 text-(--color-grey-vibrant) rtl:rotate-180" />}
                                      <IconFolder className="size-4 text-lime-500 shrink-0" />
                                      <div className="min-w-0">
                                        <p className="text-xs font-medium truncate text-foreground">{item.name}</p>
                                        <p className="text-[11px] text-(--color-grey-vibrant)">
                                          {t("common.folderSummary", {
                                            count: item.fileCount,
                                            size: formatBytes(item.totalSize),
                                          })}
                                        </p>
                                      </div>
                                    </CollapsibleTrigger>
                                  </div>

                                  <div className="gap-1.5 flex items-center">
                                    {isAuthenticated && dirPickerSupported && (
                                      <Button type="button" variant="outline" onClick={() => void handleDownloadFolder(peer.peerId, item, "directory")}>
                                        <IconFolderDown data-icon="inline-start" className="size-3.5" />
                                        <span>{t("sharedByOthers.saveFolder")}</span>
                                      </Button>
                                    )}
                                    <Button type="button" variant="outline" onClick={() => void handleDownloadFolder(peer.peerId, item, "zip")}>
                                      <IconDownload data-icon="inline-start" className="size-3.5" />
                                      <span>{t("sharedByOthers.downloadZip")}</span>
                                    </Button>
                                  </div>
                                </div>

                                <CollapsibleContent className="mt-2 pt-2 border-t border-border/50">
                                  <ul className="max-h-56 gap-1 ps-6 flex flex-col overflow-y-auto">
                                    {item.files.map((entry) => {
                                      const entryKey = makeSelectionKey(peer.peerId, entry.id)
                                      return (
                                        <li key={entry.id} className="gap-2 px-2 py-1 flex items-center justify-between rounded-lg hover:bg-(--accent)/50">
                                          <div className="min-w-0 gap-2 flex flex-1 items-center">
                                            <Checkbox checked={selectedKeys.has(entryKey)} onCheckedChange={(val) => toggleKey(entryKey, val)} aria-label={entry.relativePath} />
                                            <span className="truncate text-[11px] text-foreground">{entry.relativePath}</span>
                                          </div>
                                          <div className="gap-2 flex shrink-0 items-center">
                                            <span className="text-[11px] text-(--color-grey-vibrant)">{formatBytes(entry.size)}</span>
                                            <Button
                                              type="button"
                                              iconOnly
                                              variant="ghost"
                                              aria-label={t("common.download")}
                                              onClick={() =>
                                                void pullItemsFromPeer({
                                                  peerId: peer.peerId,
                                                  itemIds: [item.id],
                                                  fileIds: [entry.id],
                                                  saveMode: "auto",
                                                  summaryName: entry.name,
                                                  fileCount: 1,
                                                  totalBytes: entry.size,
                                                  singleFileName: entry.name,
                                                })
                                              }
                                            >
                                              <IconDownload className="size-3.5" />
                                            </Button>
                                          </div>
                                        </li>
                                      )
                                    })}
                                  </ul>
                                </CollapsibleContent>
                              </Collapsible>
                            </li>
                          )
                        }

                        return (
                          <li key={item.id} className="gap-2 rounded-xl p-2.5 flex items-start justify-between border border-border/50 bg-(--surface)/70">
                            <div className="min-w-0 gap-2.5 flex flex-1 items-start">
                              <div className="mt-0.5 size-7 bg-lime-500/10 text-lime-500 flex shrink-0 items-center justify-center rounded-lg">
                                {item.isUrl ? <IconLink className="size-3.5" /> : <IconClipboardText className="size-3.5" />}
                              </div>
                              <div className="min-w-0 flex-1">
                                {item.title && <p className="text-xs font-medium truncate text-foreground">{item.title}</p>}
                                <p className="text-xs line-clamp-3 break-all text-(--color-grey-vibrant)">{item.content}</p>
                              </div>
                            </div>

                            <div className="gap-1 flex shrink-0 items-center">
                              <Button type="button" variant="outline" onClick={() => handleCopyText(item.id, item.content)}>
                                {copiedId === item.id ? <IconCheck data-icon="inline-start" className="size-3.5 text-lime-500" /> : <IconCopy data-icon="inline-start" className="size-3.5" />}
                                <span>{t("common.copy")}</span>
                              </Button>

                              {item.isUrl && /^https?:\/\//i.test(item.content) && (
                                <a href={item.content} target="_blank" rel="noopener noreferrer" className="h-6 gap-1 rounded-2xl px-2 text-xs font-medium inline-flex items-center border border-border text-foreground hover:bg-(--accent)">
                                  <IconExternalLink className="size-3.5" />
                                  <span>{t("sharedByOthers.openLink")}</span>
                                </a>
                              )}
                            </div>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </ScrollContainer>

      {/* Compact transfer status docked inside the right area */}
      {transfers.length > 0 && (
        <div className="mt-3 pt-3 border-t border-border/60">
          <TransferActivityBar embedded />
        </div>
      )}
    </section>
  )
}
