"use client"

import React, { useState, useRef, useEffect } from "react"
import { useSession } from "@NamelessLiberty/eleuthia/context/session-context"
import { useEncryption } from "@NamelessLiberty/akaromi/context/encryption-context"
import { elysia } from "@/lib/elysia"
import {
  decryptVaultData,
  decryptVaultObject,
  deriveVaultKey,
  encryptVaultData,
  encryptVaultObject,
  setupPinUnlock,
} from "@/lib/pass-crypto"
import { deletePinUnlockRecord, getPinUnlockRecord, savePinUnlockRecord } from "@/lib/encryption-vault"
import {
  Alert,
  AlertBody,
  AlertIcon,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Label,
  PasswordInput,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Text,
  toast,
} from "@NamelessLiberty/hephaestus"
import { IconCheck, IconDownload, IconKey, IconShieldLock, IconUpload } from "@NamelessLiberty/hephaestus/icons"
import type { SettingsTabProps } from "../types"
import { useTranslations } from "next-intl"

const AUTO_LOCK_KEY = "iris:akaromi:autoLockTimeout"
const CLIPBOARD_TIMEOUT_KEY = "iris:akaromi:clipboardTimeout"

export function PassSettingsTab({}: SettingsTabProps): React.JSX.Element {
  const t = useTranslations("akaromi.settings")
  const { data: session } = useSession()
  const userId = session?.user?.id || "default_user"
  const encryption = useEncryption()

  const [autoLockTimeout, setAutoLockTimeout] = useState<number>(15)
  const [clipboardTimeout, setClipboardTimeout] = useState<number>(30)

  const [isPinActive, setIsPinActive] = useState<boolean>(false)
  const [showPinSetup, setShowPinSetup] = useState<boolean>(false)
  const [newPin, setNewPin] = useState<string>("")
  const [confirmPin, setConfirmPin] = useState<string>("")
  const [showPinValue, setShowPinValue] = useState<boolean>(false)
  const [isSavingPin, setIsSavingPin] = useState<boolean>(false)

  const [isImporting, setIsImporting] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [importSummary, setImportSummary] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    try {
      const savedAutoLock = localStorage.getItem(AUTO_LOCK_KEY)
      if (savedAutoLock !== null) setAutoLockTimeout(Number(savedAutoLock))
      const savedClip = localStorage.getItem(CLIPBOARD_TIMEOUT_KEY)
      if (savedClip !== null) setClipboardTimeout(Number(savedClip))
    } catch {}

    if (userId) {
      getPinUnlockRecord(userId)
        .then((record) => setIsPinActive(Boolean(record)))
        .catch(() => setIsPinActive(false))
    }
  }, [userId])

  const handleAutoLockChange = (minutes: number) => {
    setAutoLockTimeout(minutes)
    try {
      localStorage.setItem(AUTO_LOCK_KEY, String(minutes))
      toast.success(minutes === 0 ? "Auto-lock disabled" : `Auto-lock set to ${minutes} ${minutes === 1 ? "minute" : "minutes"}`)
    } catch {}
  }

  const handleClipboardTimeoutChange = (seconds: number) => {
    setClipboardTimeout(seconds)
    try {
      localStorage.setItem(CLIPBOARD_TIMEOUT_KEY, String(seconds))
      toast.success(seconds === 0 ? "Clipboard auto-clear disabled" : `Clipboard will clear after ${seconds} seconds`)
    } catch {}
  }

  const handleSavePin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newPin || newPin.length < 4) {
      toast.error("PIN must be at least 4 digits")
      return
    }
    if (newPin !== confirmPin) {
      toast.error("PINs do not match")
      return
    }
    if (!encryption.isActive || !encryption.secretKey) {
      toast.error("Vault must be unlocked with account password first")
      return
    }

    setIsSavingPin(true)
    try {
      const pinData = setupPinUnlock(newPin, encryption.secretKey)
      await savePinUnlockRecord(userId, pinData)
      setIsPinActive(true)
      setShowPinSetup(false)
      setNewPin("")
      setConfirmPin("")
      toast.success("PIN unlock configured successfully")
    } catch (err: any) {
      toast.error(err?.message || "Failed to configure PIN")
    } finally {
      setIsSavingPin(false)
    }
  }

  const handleDisablePin = async () => {
    if (!confirm("Are you sure you want to disable PIN unlock on this device?")) return
    try {
      await deletePinUnlockRecord(userId)
      setIsPinActive(false)
      toast.success("PIN unlock disabled")
    } catch {
      toast.error("Failed to disable PIN unlock")
    }
  }

  const handleExport = async () => {
    if (!encryption.isActive || !encryption.secretKey) {
      toast.error("Please unlock your vault first")
      return
    }

    setIsExporting(true)
    try {
      const vaultKey = deriveVaultKey(encryption.secretKey)
      const res = await elysia.akaromi.export.get()

      if (!res?.data) throw new Error("Failed to fetch vault backup")

      const rawCiphers = res.data.ciphers || []
      const decryptedItems = rawCiphers
        .map((c: any) => {
          try {
            const title = decryptVaultData(c.encryptedTitle, vaultKey)
            const data = decryptVaultObject<any>(c.encryptedData, vaultKey)
            return { id: c.id, type: c.type, title, favorite: c.favorite, data, createdAt: c.createdAt }
          } catch {
            return null
          }
        })
        .filter(Boolean)

      const exportPayload = {
        encrypted: false,
        version: "1.0",
        exportDate: new Date().toISOString(),
        folders: [],
        items: decryptedItems,
      }

      const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: "application/json" })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `iris-pass-export-${new Date().toISOString().split("T")[0]}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      toast.success("Vault exported successfully")
    } catch (err: any) {
      toast.error("Export failed: " + (err?.message || "Unknown error"))
    } finally {
      setIsExporting(false)
    }
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!encryption.isActive || !encryption.secretKey) {
      toast.error("Please unlock your vault first")
      return
    }

    setIsImporting(true)
    setImportSummary(null)

    try {
      const vaultKey = deriveVaultKey(encryption.secretKey)
      const text = await file.text()
      let parsed: any

      try {
        parsed = JSON.parse(text)
      } catch {
        toast.error("Please provide a valid JSON export (Bitwarden or Akaromi format)")
        setIsImporting(false)
        return
      }

      const rawItems: any[] = parsed.items || []
      const ciphersToImport: {
        tempFolderId?: string | null
        type: "LOGIN" | "SSH_KEY"
        encryptedTitle: string
        encryptedData: string
        favorite?: boolean
        reprompt?: "NONE" | "REQUIRE_MASTER_PASSWORD"
      }[] = []

      for (const item of rawItems) {
        const title = item.name || item.title || "Untitled"
        const favorite = Boolean(item.favorite)

        if (item.type === 1 || item.type === "LOGIN" || item.login || item.data?.username) {
          const loginPayload = {
            username: item.login?.username || item.data?.username || "",
            password: item.login?.password || item.data?.password || "",
            uris: item.login?.uris
              ? item.login.uris.map((u: any) => ({ uri: u.uri, match: u.match ?? "BASE_DOMAIN" }))
              : item.data?.uris || [],
            totpSecret: item.login?.totp || item.data?.totpSecret || "",
            notes: item.notes || item.data?.notes || "",
          }

          ciphersToImport.push({
            type: "LOGIN",
            tempFolderId: null,
            encryptedTitle: encryptVaultData(title, vaultKey),
            encryptedData: encryptVaultObject(loginPayload, vaultKey),
            favorite,
            reprompt: "NONE",
          })
        }
      }

      const res = await elysia.akaromi.import.post({ ciphers: ciphersToImport })

      if (res?.data?.success) {
        const msg = `Successfully imported ${res.data.importedCiphersCount} items.`
        setImportSummary(msg)
        toast.success(msg)
      } else {
        const errorVal = res?.error?.value
        const errorMsg = typeof errorVal === "string" ? errorVal : (errorVal as any)?.detail || (errorVal as any)?.message || "Import failed"
        throw new Error(errorMsg)
      }
    } catch (err: any) {
      toast.error("Import failed: " + (err?.message || "Invalid file format"))
    } finally {
      setIsImporting(false)
      if (fileInputRef.current) fileInputRef.current.value = ""
    }
  }

  return (
    <div className="space-y-6">
      {/* Security & Vault Preferences */}
      <Card>
        <CardHeader className="border-b border-(--border)/60">
          <div className="flex items-center gap-2">
            <IconShieldLock className="size-5 text-(--foreground)" />
            <div>
              <CardTitle className="text-sm">{t("securityVaultPrefs")}</CardTitle>
              <CardDescription className="text-xs">
                Configure auto-lock timers, clipboard protection, and device PIN unlock.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Inactivity Auto-Lock */}
          <div className="flex flex-col gap-2 border-b border-(--border)/40 pb-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Label size="s" className="font-semibold">
                Inactivity Auto-Lock
              </Label>
              <Text size="xs" color="muted">
                Automatically locks your vault when no activity is detected.
              </Text>
            </div>
            <Select value={String(autoLockTimeout)} onValueChange={(v) => handleAutoLockChange(Number(v))}>
              <SelectTrigger className="w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">1 minute</SelectItem>
                <SelectItem value="5">5 minutes</SelectItem>
                <SelectItem value="15">15 minutes (Default)</SelectItem>
                <SelectItem value="30">30 minutes</SelectItem>
                <SelectItem value="60">1 hour</SelectItem>
                <SelectItem value="0">Never (Disabled)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Clipboard Auto-Clear */}
          <div className="flex flex-col gap-2 border-b border-(--border)/40 pb-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Label size="s" className="font-semibold">
                Clipboard Auto-Clear
              </Label>
              <Text size="xs" color="muted">
                Wipes copied passwords and 2FA codes from your clipboard for privacy.
              </Text>
            </div>
            <Select value={String(clipboardTimeout)} onValueChange={(v) => handleClipboardTimeoutChange(Number(v))}>
              <SelectTrigger className="w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10 seconds</SelectItem>
                <SelectItem value="20">20 seconds</SelectItem>
                <SelectItem value="30">30 seconds (Default)</SelectItem>
                <SelectItem value="60">60 seconds</SelectItem>
                <SelectItem value="0">Never (Disabled)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* PIN Unlock Setup */}
          <div className="space-y-3 pt-1">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <Label size="s" className="font-semibold">
                    PIN Unlock
                  </Label>
                  <Badge variant={isPinActive ? "positive" : "outline"} size="xs">
                    {isPinActive ? "Active on this device" : "Not configured"}
                  </Badge>
                </div>
                <Text size="xs" color="muted" className="mt-0.5">
                  Unlock your vault with a quick 4-12 digit PIN on this browser. Rate-limited with automatic lockout after 5 failed attempts.
                </Text>
              </div>

              <div className="flex items-center gap-2">
                {isPinActive ? (
                  <>
                    <Button variant="outline" size="s" disabled={!encryption.isActive} onClick={() => setShowPinSetup(!showPinSetup)}>
                      Change PIN
                    </Button>
                    <Button variant="destructive" size="s" onClick={handleDisablePin}>
                      Disable PIN
                    </Button>
                  </>
                ) : (
                  <Button
                    variant="outline"
                    size="s"
                    disabled={!encryption.isActive}
                    onClick={() => setShowPinSetup(!showPinSetup)}
                    startIcon={<IconKey />}
                  >
                    Configure PIN
                  </Button>
                )}
              </div>
            </div>

            {!encryption.isActive && (
              <Text size="xs" color="muted">
                * Unlock your vault above using your account password to configure or update your PIN.
              </Text>
            )}

            {showPinSetup && encryption.isActive && (
              <form onSubmit={handleSavePin} className="space-y-3 rounded-xl border border-(--border) bg-(--accent)/25 p-4">
                <Text size="xs" weight="bold">
                  {isPinActive ? "Change Vault PIN" : "Set New Vault PIN"}
                </Text>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label size="s">New PIN (4-12 digits)</Label>
                    <PasswordInput
                      size="s"
                      revealed={showPinValue}
                      onRevealedChange={setShowPinValue}
                      value={newPin}
                      onChange={(e) => setNewPin(e.target.value)}
                      placeholder="••••"
                      maxLength={12}
                      className="font-mono"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label size="s">{t("confirmPin")}</Label>
                    <PasswordInput
                      size="s"
                      revealed={showPinValue}
                      onRevealedChange={setShowPinValue}
                      value={confirmPin}
                      onChange={(e) => setConfirmPin(e.target.value)}
                      placeholder="••••"
                      maxLength={12}
                      className="font-mono"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <Button type="button" variant="outline" size="xs" onClick={() => setShowPinSetup(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" size="xs" disabled={isSavingPin || !newPin || newPin.length < 4}>
                    {isSavingPin ? "Saving..." : "Save PIN"}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Import / Export Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card className="justify-between">
          <CardHeader>
            <div className="flex items-center gap-2">
              <IconUpload className="size-4 text-(--foreground)" />
              <CardTitle className="text-xs">{t("importPasswords")}</CardTitle>
            </div>
            <CardDescription className="text-xs">
              Import credentials from Bitwarden JSON or Akaromi backup. Credentials are encrypted client-side before syncing.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <input ref={fileInputRef} type="file" accept=".json,.csv" onChange={handleFileChange} className="hidden" id="settings-vault-file-import" />
            <Button
              variant="outline"
              size="s"
              fullWidth
              disabled={!encryption.isActive || isImporting}
              onClick={() => fileInputRef.current?.click()}
              startIcon={<IconUpload />}
            >
              {isImporting ? "Importing..." : "Choose File to Import"}
            </Button>
          </CardContent>
        </Card>

        <Card className="justify-between">
          <CardHeader>
            <div className="flex items-center gap-2">
              <IconDownload className="size-4 text-(--foreground)" />
              <CardTitle className="text-xs">{t("exportPasswords")}</CardTitle>
            </div>
            <CardDescription className="text-xs">
              Export an unencrypted JSON backup of all logins and credentials. Store this file in a secure encrypted volume.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              variant="outline"
              size="s"
              fullWidth
              disabled={!encryption.isActive || isExporting}
              onClick={handleExport}
              startIcon={<IconDownload />}
            >
              {isExporting ? "Exporting..." : "Export Unencrypted JSON"}
            </Button>
          </CardContent>
        </Card>
      </div>

      {importSummary && (
        <Alert priority="low">
          <AlertIcon>
            <IconCheck />
          </AlertIcon>
          <AlertBody>
            <Text size="xs">{importSummary}</Text>
          </AlertBody>
        </Alert>
      )}
    </div>
  )
}
