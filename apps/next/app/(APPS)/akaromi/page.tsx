"use client"

import React, { useState, useEffect, useMemo } from "react"
import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { AkaromiUnlockCard, CipherIcon, PassCipherModal, PassGeneratorDialog, calculatePasswordEntropy, usePass } from "@NamelessLiberty/akaromi"
import type { AkaromiSubtype, DecryptedLoginData } from "@NamelessLiberty/akaromi"
import { Badge, Button, Card, CardContent, Collapsible, CollapsibleContent, CollapsibleTrigger, CopyButton, Text, toast } from "@NamelessLiberty/hephaestus"
import { IconArrowRight, IconCreditCard, IconHome, IconKey, IconLock, IconNote, IconPlus, IconRefresh, IconShieldLock, IconSparkles, IconStar, IconTerminal2 } from "@NamelessLiberty/hephaestus/icons"
import { useTranslations } from "next-intl"
export default function AkaromiHomePage() {
  const t = useTranslations("akaromi.pages.home")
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
      <div className="p-8 flex flex-1 items-center justify-center">
        <div className="gap-2 text-xs flex items-center text-(--color-grey-vibrant)">
          <Image src="/icons/akaromi.png" alt={t("akaromiAlt")} width={16} height={16} className="animate-pulse object-contain" />
          <span>{t("loading")}</span>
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
    <div className="min-h-0 px-3 py-4 sm:px-6 sm:py-6 flex h-full w-full flex-1 flex-col overflow-y-auto">
      <div className="gap-5 pb-12 flex w-full flex-col">
        {/* Top Bar matching Borealis */}
        <div className="gap-3 flex flex-wrap items-center justify-between">
          <div className="gap-2.5 flex items-center">
            <IconHome className="size-5 text-(--color-primary-vibrant)" />
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl font-heading text-(--foreground)">{t("home")}</h1>
            <Badge variant="positive" size="xs">
              Vault Unlocked
            </Badge>
          </div>

          <div className="gap-2 flex flex-wrap items-center">
            <Button variant="outline" size="s" onClick={handleSync} disabled={isSyncing} startIcon={<IconRefresh className={isSyncing ? "animate-spin" : undefined} />}>
              Sync
            </Button>

            <Button variant="outline" size="s" onClick={() => setGeneratorOpen(true)} startIcon={<IconSparkles />}>
              Generator
            </Button>

            <Button
              size="s"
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
              onClick={() => {
                lockVault()
                toast.info("Vault locked")
              }}
              aria-label={t("lockVault")}
            >
              <IconLock />
            </Button>
          </div>
        </div>

        {/* Vault Overview Section (Borealis Collapsible Card Style) */}
        <Collapsible variant="default" size="s" defaultOpen className="gap-0 w-full">
          <div className="gap-2 flex items-center justify-between select-none">
            <CollapsibleTrigger className="group min-w-0 gap-2 px-1 py-0.5 text-sm font-bold tracking-tight flex items-center rounded-(--radius-md) text-start font-heading text-(--foreground) transition-colors hover:text-(--color-primary-vibrant)">
              <IconShieldLock className="size-4 shrink-0 text-(--color-primary-vibrant)" />
              <span className="truncate">{t("vault")}</span>
              <Badge variant="outline" size="xs" effect="frost" className="font-mono tabular-nums">
                {counts.total}
              </Badge>
            </CollapsibleTrigger>

            <Link href="/akaromi/vault" className="gap-1 text-xs font-medium flex items-center text-(--color-grey-vibrant) transition-colors hover:text-(--foreground)">
              <span>{t("openVault")}</span>
              <IconArrowRight className="size-3" />
            </Link>
          </div>

          <CollapsibleContent className="pt-3">
            <div className="gap-3 sm:grid-cols-3 lg:grid-cols-6 grid grid-cols-2">
              {metricCards.map((m) => {
                const Icon = m.icon
                return (
                  <Link key={m.href} href={m.href} className="group block">
                    <Card variant="outline" className="h-full bg-(--background)/40 transition-colors group-hover:border-(--color-primary-vibrant)/40 group-hover:bg-(--accent)/30">
                      <CardContent className="gap-3 flex flex-col justify-between">
                        <div className="flex items-center justify-between">
                          <Text size="xs" color="muted" weight="medium">
                            {m.label}
                          </Text>
                          <Icon className={`size-4 ${m.iconClass ?? "text-(--color-grey-vibrant) group-hover:text-(--foreground)"}`} />
                        </div>
                        <span className="text-2xl font-bold font-mono text-(--foreground) tabular-nums">{m.count}</span>
                      </CardContent>
                    </Card>
                  </Link>
                )
              })}
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Favorite Logins Section (Borealis Collapsible Card Style) */}
        <Collapsible variant="default" size="s" defaultOpen className="gap-0 w-full">
          <div className="gap-2 flex items-center justify-between select-none">
            <CollapsibleTrigger className="group min-w-0 gap-2 px-1 py-0.5 text-sm font-bold tracking-tight flex items-center rounded-(--radius-md) text-start font-heading text-(--foreground) transition-colors hover:text-(--color-primary-vibrant)">
              <IconStar className="size-4 shrink-0 text-(--color-warning-vibrant)" />
              <span className="truncate">{t("favorites")}</span>
              <Badge variant="outline" size="xs" effect="frost" className="font-mono tabular-nums">
                {favoriteItems.length}
              </Badge>
            </CollapsibleTrigger>

            <Link href="/akaromi/vault/favorites" className="gap-1 text-xs font-medium flex items-center text-(--color-grey-vibrant) transition-colors hover:text-(--foreground)">
              <span>{t("viewAll")}</span>
              <IconArrowRight className="size-3" />
            </Link>
          </div>

          <CollapsibleContent className="pt-3">
            {favoriteItems.length === 0 ? (
              <div className="h-28 rounded-xl p-4 flex flex-col items-center justify-center border border-dashed border-(--border) text-center">
                <Text size="xs" color="muted">
                  No favorite items starred yet
                </Text>
                <Text size="xs" color="muted" className="mt-1 opacity-80">
                  Star important logins in your vault for fast access
                </Text>
              </div>
            ) : (
              <div className="gap-2 sm:grid-cols-2 lg:grid-cols-3 grid grid-cols-1">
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
                      className="gap-3 rounded-xl p-3 flex cursor-pointer items-center justify-between border border-(--border)/60 bg-(--background)/40 transition-colors hover:border-(--color-primary-vibrant)/40 hover:bg-(--accent)/40"
                    >
                      <div className="min-w-0 gap-3 flex items-center">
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

                      <div className="gap-1 flex shrink-0 items-center" onClick={(e) => e.stopPropagation()}>
                        {username && <CopyButton value={username} size="xs" aria-label={t("copyUsername")} onCopy={() => toast.success("Username copied to clipboard")} />}
                        {login?.password && (
                          <Button variant="ghost" size="xs" iconOnly onClick={() => copySensitiveText(login.password, "Password")} aria-label={t("copyPassword")}>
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
        <Collapsible variant="default" size="s" defaultOpen className="gap-0 w-full">
          <div className="gap-2 flex items-center justify-between select-none">
            <CollapsibleTrigger className="group min-w-0 gap-2 px-1 py-0.5 text-sm font-bold tracking-tight flex items-center rounded-(--radius-md) text-start font-heading text-(--foreground) transition-colors hover:text-(--color-primary-vibrant)">
              <IconKey className="size-4 shrink-0 text-(--color-primary-vibrant)" />
              <span className="truncate">{t("recentlyModified")}</span>
              <Badge variant="outline" size="xs" effect="frost" className="font-mono tabular-nums">
                {recentItems.length}
              </Badge>
            </CollapsibleTrigger>

            <Link href="/akaromi/vault" className="gap-1 text-xs font-medium flex items-center text-(--color-grey-vibrant) transition-colors hover:text-(--foreground)">
              <span>{t("viewAll")}</span>
              <IconArrowRight className="size-3" />
            </Link>
          </div>

          <CollapsibleContent className="pt-3">
            {recentItems.length === 0 ? (
              <div className="h-28 rounded-xl p-4 flex flex-col items-center justify-center border border-dashed border-(--border) text-center">
                <Text size="xs" color="muted">
                  No items stored in your vault yet
                </Text>
              </div>
            ) : (
              <div className="gap-2 sm:grid-cols-2 lg:grid-cols-3 grid grid-cols-1">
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
                      className="gap-3 rounded-xl p-3 flex cursor-pointer items-center justify-between border border-(--border)/60 bg-(--background)/40 transition-colors hover:border-(--color-primary-vibrant)/40 hover:bg-(--accent)/40"
                    >
                      <div className="min-w-0 gap-3 flex items-center">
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

                      <div className="gap-1 flex shrink-0 items-center" onClick={(e) => e.stopPropagation()}>
                        {username && <CopyButton value={username} size="xs" aria-label={t("copyUsername")} onCopy={() => toast.success("Username copied to clipboard")} />}
                        {login?.password && (
                          <Button variant="ghost" size="xs" iconOnly onClick={() => copySensitiveText(login.password, "Password")} aria-label={t("copyPassword")}>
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
