"use client"

import React, { useState, useEffect } from "react"
import {
  Alert,
  AlertBody,
  AlertIcon,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  PasswordInput,
  Text,
} from "@NamelessLiberty/hephaestus"
import { IconAlertCircle, IconLock, IconLockOpen } from "@NamelessLiberty/hephaestus/icons"
import { toast } from "sonner"
import { usePass } from "@NamelessLiberty/akaromi/context/pass-context"

export interface AkaromiUnlockCardProps {
  description?: string
}

export function AkaromiUnlockCard({
  description = "Unlock your encrypted vault to access your credentials, notes, and cards.",
}: AkaromiUnlockCardProps): React.JSX.Element {
  const { unlockVault, unlockWithPin, isPinUnlockAvailable } = usePass()

  const [unlockMode, setUnlockMode] = useState<"pin" | "password">(isPinUnlockAvailable ? "pin" : "password")
  const [pin, setPin] = useState("")
  const [password, setPassword] = useState("")
  const [isUnlocking, setIsUnlocking] = useState(false)
  const [unlockError, setUnlockError] = useState<string | null>(null)

  useEffect(() => {
    setUnlockMode(isPinUnlockAvailable ? "pin" : "password")
  }, [isPinUnlockAvailable])

  const handleUnlockPin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!pin.trim()) return

    setIsUnlocking(true)
    setUnlockError(null)
    const result = await unlockWithPin(pin.trim())
    setIsUnlocking(false)

    if (result.success) {
      setPin("")
      toast.success("Vault unlocked")
    } else {
      setUnlockError(result.error || "Incorrect PIN. Please try again.")
    }
  }

  const handleUnlockPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!password.trim()) return

    setIsUnlocking(true)
    setUnlockError(null)
    const result = await unlockVault(password)
    setIsUnlocking(false)

    if (result.success) {
      setPassword("")
      toast.success("Vault unlocked")
    } else {
      setUnlockError(result.error || "Incorrect account password. Please try again.")
    }
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-1 items-center justify-center p-4">
      <Card size="l" borderRadius="xl" className="w-full max-w-sm">
        <CardHeader className="items-center text-center">
          <div className="mb-1 flex size-14 items-center justify-center rounded-2xl border border-(--border) bg-(--accent)/50">
            <IconLock className="size-7 text-(--color-dim-pastel)" />
          </div>
          <CardTitle className="text-xl">Akaromi Vault</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {unlockError && (
            <Alert priority="extreme">
              <AlertIcon>
                <IconAlertCircle />
              </AlertIcon>
              <AlertBody>
                <Text size="xs">{unlockError}</Text>
              </AlertBody>
            </Alert>
          )}

          {unlockMode === "pin" ? (
            <form onSubmit={handleUnlockPin} className="space-y-4">
              <PasswordInput
                size="l"
                borderRadius="l"
                inputMode="numeric"
                placeholder="Enter PIN..."
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                autoFocus
                className="text-center text-lg tracking-widest"
              />

              <Button type="submit" fullWidth size="l" borderRadius="l" disabled={isUnlocking || !pin.trim()} startIcon={<IconLockOpen />}>
                {isUnlocking ? "Decrypting..." : "Unlock with PIN"}
              </Button>

              <div className="text-center">
                <Button
                  type="button"
                  variant="link"
                  size="xs"
                  onClick={() => {
                    setUnlockMode("password")
                    setUnlockError(null)
                  }}
                >
                  Use Master Password instead
                </Button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleUnlockPassword} className="space-y-4">
              <PasswordInput
                size="l"
                borderRadius="l"
                placeholder="Account password..."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoFocus
              />

              <Button type="submit" fullWidth size="l" borderRadius="l" disabled={isUnlocking || !password.trim()} startIcon={<IconLockOpen />}>
                {isUnlocking ? "Decrypting..." : "Unlock Vault"}
              </Button>

              {isPinUnlockAvailable && (
                <div className="text-center">
                  <Button
                    type="button"
                    variant="link"
                    size="xs"
                    onClick={() => {
                      setUnlockMode("pin")
                      setUnlockError(null)
                    }}
                  >
                    Use PIN instead
                  </Button>
                </div>
              )}
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
