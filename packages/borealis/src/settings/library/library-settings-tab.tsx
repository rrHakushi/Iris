"use client"

import React, { useCallback, useEffect, useState } from "react"
import {
  Badge,
  Button,
  Card,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Spinner,
  Switch,
  toast,
} from "@NamelessLiberty/hephaestus"
import { hasPermission, IRISFlags } from "@NamelessLiberty/permissions"
import { useUser } from "@NamelessLiberty/eleuthia/context/user-context"
import { IconPlus, IconRefresh, IconTrash } from "@NamelessLiberty/hephaestus/icons"
import { borealisLibraryClient, type AdminLibraryRecord } from "../../library/library-client"

export interface LibrarySettingsTabProps {
  onOpenChange?: (open: boolean) => void
  setFooterContent?: (node: React.ReactNode | null) => void
}

export function LibrarySettingsTab(_props: LibrarySettingsTabProps) {
  const { user } = useUser()
  const canManage =
    hasPermission(user?.permissions ?? null, IRISFlags.ADMINISTRATOR) ||
    hasPermission(user?.permissions ?? null, IRISFlags.MANAGE_MEDIA_LIBRARIES)

  // User Playback & Auto-Track Preferences
  const [autoTrack, setAutoTrack] = useState(true)
  const [autoplayNext, setAutoplayNext] = useState(true)
  const [prefAudioLang, setPrefAudioLang] = useState("")
  const [prefSubLang, setPrefSubLang] = useState("")
  const [savingPrefs, setSavingPrefs] = useState(false)

  // Admin Library Management
  const [libraries, setLibraries] = useState<AdminLibraryRecord[]>([])
  const [loadingLibs, setLoadingLibs] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)

  // Create form
  const [name, setName] = useState("")
  const [type, setType] = useState<"ANIME" | "TV" | "MOVIE" | "BOOK">("ANIME")
  const [threshold, setThreshold] = useState(90)
  const [isPublic, setIsPublic] = useState(true)
  const [creating, setCreating] = useState(false)

  const loadData = useCallback(async () => {
    try {
      const prefs = await borealisLibraryClient.getPreferences()
      setAutoTrack(prefs.autoTrackEnabled)
      setAutoplayNext(prefs.autoplayNext)
      setPrefAudioLang(prefs.preferredAudioLang ?? "")
      setPrefSubLang(prefs.preferredSubLang ?? "")
    } catch {
      /* ignored */
    }

    if (!canManage) return
    setLoadingLibs(true)
    try {
      const res = await borealisLibraryClient.listAdminLibraries()
      setLibraries(res.libraries)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load libraries")
    } finally {
      setLoadingLibs(false)
    }
  }, [canManage])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const handleSavePrefs = async () => {
    setSavingPrefs(true)
    try {
      await borealisLibraryClient.updatePreferences({
        autoTrackEnabled: autoTrack,
        autoplayNext,
        preferredAudioLang: prefAudioLang.trim() || null,
        preferredSubLang: prefSubLang.trim() || null,
      })
      toast.success("Playback & tracking preferences saved")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save preferences")
    } finally {
      setSavingPrefs(false)
    }
  }

  const handleCreateLibrary = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      toast.error("Library name is required")
      return
    }
    setCreating(true)
    try {
      await borealisLibraryClient.createLibrary({
        name: name.trim(),
        type,
        scrobbleThreshold: threshold,
        autoWatch: true,
        isPublic,
      })
      toast.success(`Library "${name.trim()}" created with private RustFS bucket`)
      setCreateOpen(false)
      setName("")
      await loadData()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create library")
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Personal Playback & Auto-Tracking Preferences */}
      <Card className="space-y-4 p-4">
        <div>
          <h3 className="text-sm font-semibold">Playback & Automatic Tracking</h3>
          <p className="text-xs text-muted-foreground">
            Control how Borealis Media Player saves your progress and updates your Borealis lists.
          </p>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium">Automatic Borealis Tracking</div>
            <div className="text-xs text-muted-foreground">Automatically increment episodes / complete movies when watch threshold is met.</div>
          </div>
          <Switch checked={autoTrack} onCheckedChange={setAutoTrack} />
        </div>

        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium">Auto-Play Next Episode</div>
            <div className="text-xs text-muted-foreground">Start a 5-second countdown to the next episode when playback ends.</div>
          </div>
          <Switch checked={autoplayNext} onCheckedChange={setAutoplayNext} />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="pref-audio-lang">Preferred Audio Language (ISO)</Label>
            <Input
              id="pref-audio-lang"
              value={prefAudioLang}
              onChange={(e) => setPrefAudioLang(e.target.value)}
              placeholder="e.g. jpn, eng"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pref-sub-lang">Preferred Subtitle Language (ISO)</Label>
            <Input
              id="pref-sub-lang"
              value={prefSubLang}
              onChange={(e) => setPrefSubLang(e.target.value)}
              placeholder="e.g. eng"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <Button disabled={savingPrefs} onClick={() => void handleSavePrefs()}>
            {savingPrefs ? "Saving..." : "Save Preferences"}
          </Button>
        </div>
      </Card>

      {/* Admin Library Mapping Section */}
      {canManage && (
        <Card className="space-y-4 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold">Media Libraries</h3>
              <p className="text-xs text-muted-foreground">
                Each library gets its own private RustFS bucket for media or book uploads.
              </p>
            </div>
            <Button onClick={() => setCreateOpen(true)}>
              <IconPlus className="mr-1.5 size-4" />
              Add Library
            </Button>
          </div>

          {loadingLibs ? (
            <div className="flex justify-center py-6">
              <Spinner className="size-5" />
            </div>
          ) : libraries.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
              No custom media libraries configured yet.
            </div>
          ) : (
            <div className="space-y-2">
              {libraries.map((lib) => (
                <div
                  key={lib.id}
                  className="flex flex-col justify-between gap-3 rounded-lg border border-border p-3 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{lib.name}</span>
                      <Badge variant="secondary">{lib.type}</Badge>
                      <Badge variant={lib.scanStatus === "ERROR" ? "destructive" : "outline"}>{lib.scanStatus}</Badge>
                      <span className="text-xs text-muted-foreground">
                        {lib.itemCount} items · {lib.scrobbleThreshold}% scrobble
                      </span>
                    </div>
                    <div className="truncate font-mono text-xs text-muted-foreground">
                      RustFS bucket: {lib.bucketName || "(pending)"}
                    </div>
                    {lib.lastScanError && <div className="text-xs text-destructive">{lib.lastScanError}</div>}
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <Button
                      variant="outline"
                      onClick={() =>
                        void borealisLibraryClient
                          .triggerScan(lib.id)
                          .then(() => {
                            toast.success(`Scan queued for "${lib.name}"`)
                            void loadData()
                          })
                          .catch((err) => toast.error(err instanceof Error ? err.message : "Scan failed"))
                      }
                    >
                      <IconRefresh className="mr-1.5 size-3.5" />
                      Scan
                    </Button>
                    <Button
                      variant="ghost"
                      className="text-destructive hover:text-destructive"
                      onClick={() =>
                        void borealisLibraryClient
                          .deleteLibrary(lib.id)
                          .then(() => {
                            toast.success(`Deleted "${lib.name}"`)
                            void loadData()
                          })
                          .catch((err) => toast.error(err instanceof Error ? err.message : "Delete failed"))
                      }
                    >
                      <IconTrash className="size-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Create Library Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Media Library</DialogTitle>
            <DialogDescription>Creates a private RustFS bucket for this library and configures Borealis metadata matching.</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateLibrary} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="lib-name">Library Name</Label>
              <Input id="lib-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Books / Anime / Movies" required />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lib-type">Media Type</Label>
              <select
                id="lib-type"
                value={type}
                onChange={(e) => setType(e.target.value as "ANIME" | "TV" | "MOVIE" | "BOOK")}
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
              >
                <option value="ANIME">Anime</option>
                <option value="TV">TV Shows</option>
                <option value="MOVIE">Movies</option>
                <option value="BOOK">Books (EPUB / PDF)</option>
              </select>
            </div>

            <div className="rounded-md border border-border/60 bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
              A private RustFS bucket will be created automatically for this library. Upload files directly from the library page.
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lib-threshold">Auto-Track Scrobble Threshold ({threshold}%)</Label>
              <input
                id="lib-threshold"
                type="range"
                min={50}
                max={100}
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="w-full accent-primary"
              />
            </div>

            <div className="flex items-center justify-between">
              <Label>Visible to all users</Label>
              <Switch checked={isPublic} onCheckedChange={setIsPublic} />
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={creating}>
                {creating ? "Creating..." : "Create Library"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

    </div>
  )
}
