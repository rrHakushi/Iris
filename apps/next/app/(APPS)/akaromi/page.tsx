"use client"

import React, { useState, useEffect, useMemo } from "react"
import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"
import {
  AkaromiUnlockCard,
  CipherIcon,
  PassCipherModal,
  PassGeneratorDialog,
  calculatePasswordEntropy,
  usePass,
} from "@NamelessLiberty/akaromi"
import type { AkaromiSubtype, DecryptedLoginData } from "@NamelessLiberty/akaromi"
import {
  Badge,
  Button,
  Card,
  CardContent,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  CopyButton,
  Text,
} from "@NamelessLiberty/hephaestus"
import {
  IconArrowRight,
  IconCreditCard,
  IconHome,
  IconKey,
  IconLock,
  IconNote,
  IconPlus,
  IconRefresh,
  IconShieldLock,
  IconSparkles,
  IconStar,
  IconTerminal2,
} from "@NamelessLiberty/hephaestus/icons"
import { toast } from "sonner"

export default function AkaromiHomePage() {
  const router = useRouter()
  const { isUnlocked, ciphers, lockVault, refreshData, copySensitiveText, setSelectedCipherId } = usePass()

  const [isMounted, setIsMounted] = useState(false)
  useEffect(() => {
    setIsMounted(true)
  }, [])

  const [modalOpen, setModalOpen] = useState(false)
  const [modalInitialSubtype, setModalInitialSubtype] = useState<AkaromiSubtype>("login")
  const [generatorOpen, setGeneratorOpen] = useState(false)
  const [isSyncing, setIsSyncing] = useState(false)

  const handleSync = async () => {
    setIsSyncing(true)
    try {
      await refreshData()
      toast.success("Vault synchronized")
    } catch {
      toast.error("Failed to sync vault")
    } finally {
      setIsSyncing(false)
    }
  }

  const activeCiphers = useMemo(() => ciphers.filter((c) => c.deletedAt === null), [ciphers])

  const counts = useMemo(() => {
    let logins = 0
    let notes = 0
    let cards = 0
    let ssh = 0
    let identities = 0
    let favorites = 0
    let weakPasswords = 0

    for (const c of activeCiphers) {
      if (c.favorite) favorites++
      const subtype = c.data?.itemType || (c.type === "SSH_KEY" ? "ssh" : "login")

      if (subtype === "login") {
        logins++
        const pwd = (c.data as DecryptedLoginData)?.password
        if (pwd && calculatePasswordEntropy(pwd).entropyBits < 40) {
          weakPasswords++
        }
      } else if (subtype === "note") {
        notes++
      } else if (subtype === "card") {
        cards++
      } else if (subtype === "ssh") {
        ssh++
      } else if (subtype === "identity") {
        identities++
      }
    }

    return { total: activeCiphers.length, logins, notes, cards, ssh, identities, favorites, weakPasswords }
  }, [activeCiphers])

  const recentItems = useMemo(() => {
    return [...activeCiphers].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()).slice(0, 6)
  }, [activeCiphers])

  const favoriteItems = useMemo(() => {
    return activeCiphers.filter((c) => c.favorite).slice(0, 6)
  }, [activeCiphers])

  if (!isMounted) {
    return (
      <div className="flex flex-1 items-center justify-center p-8">
        <div className="flex items-center gap-2 text-xs text-(--color-dim-pastel)">
          <Image src="/icons/akaromi.png" alt="Akaromi" width={16} height={16} className="animate-pulse object-contain" />
          <span>Loading Akaromi...</span>
        </div>
      </div>
    )
  }

  if (!isUnlocked) {
    return <AkaromiUnlockCard />
  }

  const metricCards = [
    { href: "/akaromi/vault", label: "All Items", count: counts.total, icon: IconShieldLock },
    { href: "/akaromi/vault/logins", label: "Logins", count: counts.logins, icon: IconKey },
    { href: "/akaromi/vault/notes", label: "Notes", count: counts.notes, icon: IconNote },
    { href: "/akaromi/vault/cards", label: "Cards", count: counts.cards, icon: IconCreditCard },
    { href: "/akaromi/vault/favorites", label: "Favorites", count: counts.favorites, icon: IconStar, iconClass: "text-(--color-warning-vibrant)" },
    { href: "/akaromi/vault/ssh", label: "SSH Keys", count: counts.ssh, icon: IconTerminal2 },
  ]

  return (
    <div className="flex h-full min-h-0 w-full flex-1 flex-col overflow-y-auto px-3 py-4 sm:px-6 sm:py-6">
      <div className="flex w-full flex-col gap-5 pb-12">
        {/* Top Bar matching Borealis */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <IconHome className="size-5 text-(--color-primary-vibrant)" />
            <h1 className="font-heading text-xl font-bold tracking-tight text-(--foreground) sm:text-2xl">Home</h1>
            <Badge variant="positive" size="xs" borderRadius="full">
              Vault Unlocked
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="s"
              borderRadius="xl"
              onClick={handleSync}
              disabled={isSyncing}
              startIcon={<IconRefresh className={isSyncing ? "animate-spin" : undefined} />}
            >
              Sync
            </Button>

            <Button variant="outline" size="s" borderRadius="xl" onClick={() => setGeneratorOpen(true)} startIcon={<IconSparkles />}>
              Generator
            </Button>

            <Button
              size="s"
              borderRadius="xl"
              onClick={() => {
                setModalInitialSubtype("login")
                setModalOpen(true)
              }}
              startIcon={<IconPlus strokeWidth={2.5} />}
            >
              New Item
            </Button>

            <Button
              variant="ghost"
              size="s"
              iconOnly
              borderRadius="xl"
              onClick={() => {
                lockVault()
                toast.info("Vault locked")
              }}
              aria-label="Lock vault"
            >
              <IconLock />
            </Button>
          </div>
        </div>

        {/* Vault Overview Section (Borealis Collapsible Card Style) */}
        <Collapsible variant="default" size="s" borderRadius="xl" defaultOpen className="w-full gap-0">
          <div className="flex items-center justify-between gap-2 select-none">
            <CollapsibleTrigger className="group flex min-w-0 items-center gap-2 rounded-(--radius-md) px-1 py-0.5 text-start font-heading text-sm font-bold tracking-tight text-(--foreground) transition-colors hover:text-(--color-primary-vibrant)">
              <IconShieldLock className="size-4 shrink-0 text-(--color-primary-vibrant)" />
              <span className="truncate">Vault</span>
              <Badge variant="outline" size="xs" effect="frost" borderRadius="full" className="font-mono tabular-nums">
                {counts.total}
              </Badge>
            </CollapsibleTrigger>

            <Link
              href="/akaromi/vault"
              className="flex items-center gap-1 text-xs font-medium text-(--color-dim-pastel) transition-colors hover:text-(--foreground)"
            >
              <span>Open Vault</span>
              <IconArrowRight className="size-3" />
            </Link>
          </div>

          <CollapsibleContent className="pt-3">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {metricCards.map((m) => {
                const Icon = m.icon
                return (
                  <Link key={m.href} href={m.href} className="group block">
                    <Card variant="outline" borderRadius="l" className="h-full bg-(--background)/40 transition-colors group-hover:border-(--color-primary-vibrant)/40 group-hover:bg-(--accent)/30">
                      <CardContent className="flex flex-col justify-between gap-3">
                        <div className="flex items-center justify-between">
                          <Text size="xs" color="muted" weight="medium">
                            {m.label}
                          </Text>
                          <Icon className={`size-4 ${m.iconClass ?? "text-(--color-dim-pastel) group-hover:text-(--foreground)"}`} />
                        </div>
                        <span className="font-mono text-2xl font-bold tabular-nums text-(--foreground)">{m.count}</span>
                      </CardContent>
                    </Card>
                  </Link>
                )
              })}
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Favorite Logins Section (Borealis Collapsible Card Style) */}
        <Collapsible variant="default" size="s" borderRadius="xl" defaultOpen className="w-full gap-0">
          <div className="flex items-center justify-between gap-2 select-none">
            <CollapsibleTrigger className="group flex min-w-0 items-center gap-2 rounded-(--radius-md) px-1 py-0.5 text-start font-heading text-sm font-bold tracking-tight text-(--foreground) transition-colors hover:text-(--color-primary-vibrant)">
              <IconStar className="size-4 shrink-0 text-(--color-warning-vibrant)" />
              <span className="truncate">Favorites</span>
              <Badge variant="outline" size="xs" effect="frost" borderRadius="full" className="font-mono tabular-nums">
                {favoriteItems.length}
              </Badge>
            </CollapsibleTrigger>

            <Link
              href="/akaromi/vault/favorites"
              className="flex items-center gap-1 text-xs font-medium text-(--color-dim-pastel) transition-colors hover:text-(--foreground)"
            >
              <span>View all</span>
              <IconArrowRight className="size-3" />
            </Link>
          </div>

          <CollapsibleContent className="pt-3">
            {favoriteItems.length === 0 ? (
              <div className="flex h-28 flex-col items-center justify-center rounded-xl border border-dashed border-(--border) p-4 text-center">
                <Text size="xs" color="muted">
                  No favorite items starred yet
                </Text>
                <Text size="xs" color="muted" className="mt-1 opacity-80">
                  Star important logins in your vault for fast access
                </Text>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {favoriteItems.map((item) => {
                  const login = item.data as DecryptedLoginData
                  const username = login?.username || login?.email || ""
                  return (
                    <div
                      key={item.id}
                      onClick={() => {
                        setSelectedCipherId(item.id)
                        router.push("/akaromi/vault")
                      }}
                      className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-(--border)/60 bg-(--background)/40 p-3 transition-colors hover:border-(--color-primary-vibrant)/40 hover:bg-(--accent)/40"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <CipherIcon item={item} size="md" />
                        <div className="min-w-0">
                          <Text size="xs" weight="semibold" truncate>
                            {item.title}
                          </Text>
                          <Text size="xs" color="muted" truncate>
                            {username || "No username"}
                          </Text>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        {username && (
                          <CopyButton
                            value={username}
                            size="xs"
                            aria-label="Copy Username"
                            onCopy={() => toast.success("Username copied to clipboard")}
                          />
                        )}
                        {login?.password && (
                          <Button
                            variant="ghost"
                            size="xs"
                            iconOnly
                            onClick={() => copySensitiveText(login.password, "Password")}
                            aria-label="Copy Password"
                          >
                            <IconKey />
                          </Button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CollapsibleContent>
        </Collapsible>

        {/* Recently Modified Section (Borealis Collapsible Card Style) */}
        <Collapsible variant="default" size="s" borderRadius="xl" defaultOpen className="w-full gap-0">
          <div className="flex items-center justify-between gap-2 select-none">
            <CollapsibleTrigger className="group flex min-w-0 items-center gap-2 rounded-(--radius-md) px-1 py-0.5 text-start font-heading text-sm font-bold tracking-tight text-(--foreground) transition-colors hover:text-(--color-primary-vibrant)">
              <IconKey className="size-4 shrink-0 text-(--color-primary-vibrant)" />
              <span className="truncate">Recently Modified</span>
              <Badge variant="outline" size="xs" effect="frost" borderRadius="full" className="font-mono tabular-nums">
                {recentItems.length}
              </Badge>
            </CollapsibleTrigger>

            <Link
              href="/akaromi/vault"
              className="flex items-center gap-1 text-xs font-medium text-(--color-dim-pastel) transition-colors hover:text-(--foreground)"
            >
              <span>View all</span>
              <IconArrowRight className="size-3" />
            </Link>
          </div>

          <CollapsibleContent className="pt-3">
            {recentItems.length === 0 ? (
              <div className="flex h-28 flex-col items-center justify-center rounded-xl border border-dashed border-(--border) p-4 text-center">
                <Text size="xs" color="muted">
                  No items stored in your vault yet
                </Text>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {recentItems.map((item) => {
                  const login = item.data as DecryptedLoginData
                  const username = login?.username || login?.email || ""
                  return (
                    <div
                      key={item.id}
                      onClick={() => {
                        setSelectedCipherId(item.id)
                        router.push("/akaromi/vault")
                      }}
                      className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-(--border)/60 bg-(--background)/40 p-3 transition-colors hover:border-(--color-primary-vibrant)/40 hover:bg-(--accent)/40"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <CipherIcon item={item} size="md" />
                        <div className="min-w-0">
                          <Text size="xs" weight="semibold" truncate>
                            {item.title}
                          </Text>
                          <Text size="xs" color="muted" truncate>
                            {username || item.type.toLowerCase()}
                          </Text>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        {username && (
                          <CopyButton
                            value={username}
                            size="xs"
                            aria-label="Copy Username"
                            onCopy={() => toast.success("Username copied to clipboard")}
                          />
                        )}
                        {login?.password && (
                          <Button
                            variant="ghost"
                            size="xs"
                            iconOnly
                            onClick={() => copySensitiveText(login.password, "Password")}
                            aria-label="Copy Password"
                          >
                            <IconKey />
                          </Button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CollapsibleContent>
        </Collapsible>
      </div>

      {/* New Cipher Drawer */}
      <PassCipherModal open={modalOpen} onOpenChange={setModalOpen} initialSubtype={modalInitialSubtype} />

      {/* Password Generator Dialog */}
      <PassGeneratorDialog
        isOpen={generatorOpen}
        onOpenChange={setGeneratorOpen}
        onApplyPassword={(pwd) => {
          copySensitiveText(pwd, "Generated Password")
        }}
      />
    </div>
  )
}
