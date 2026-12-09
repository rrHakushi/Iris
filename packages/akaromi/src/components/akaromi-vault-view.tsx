"use client"

import React, { useState, useEffect } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { usePass } from "@NamelessLiberty/akaromi/context/pass-context"
import { AkaromiUnlockCard } from "./akaromi-unlock-card"
import { PassCipherList } from "./pass-cipher-list"
import { PassCipherDetail } from "./pass-cipher-detail"
import { PassCipherModal } from "./pass-cipher-modal"
import { PassGeneratorDialog } from "./pass-generator-dialog"
import {
  Button,
  Card,
  Dropdown,
  DropdownContent,
  DropdownItem,
  DropdownLabel,
  DropdownSeparator,
  DropdownTrigger,
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  Text,
  cn,
} from "@NamelessLiberty/hephaestus"
import {
  IconArrowsSort,
  IconCheck,
  IconCreditCard,
  IconDots,
  IconId,
  IconKey,
  IconLock,
  IconNote,
  IconPencil,
  IconPlus,
  IconRefresh,
  IconSearch,
  IconShieldLock,
  IconStar,
  IconTerminal2,
  IconTrash,
  IconUser,
  IconX,
} from "@NamelessLiberty/hephaestus/icons"
import { toast } from "sonner"
import type { AkaromiSubtype, PassSortOption } from "@NamelessLiberty/akaromi/lib/pass-types"

interface AkaromiVaultViewProps {
  filter?: string
  hideToolbar?: boolean
}

const VAULT_CATEGORIES = [
  { id: "all", label: "All Items", href: "/akaromi/vault", icon: IconShieldLock },
  { id: "favorites", label: "Favorites", href: "/akaromi/vault/favorites", icon: IconStar },
  { id: "logins", label: "Logins", href: "/akaromi/vault/logins", icon: IconKey },
  { id: "notes", label: "Notes", href: "/akaromi/vault/notes", icon: IconNote },
  { id: "cards", label: "Cards", href: "/akaromi/vault/cards", icon: IconCreditCard },
  { id: "ssh", label: "SSH Keys", href: "/akaromi/vault/ssh", icon: IconTerminal2 },
  { id: "identities", label: "Identities", href: "/akaromi/vault/identities", icon: IconId },
  { id: "trash", label: "Trash", href: "/akaromi/vault/trash", icon: IconTrash },
] as const

export const SORT_OPTIONS: { id: PassSortOption; label: string }[] = [
  { id: "title_asc", label: "Title (A \u2192 Z)" },
  { id: "title_desc", label: "Title (Z \u2192 A)" },
  { id: "favorites_first", label: "Favorites first" },
  { id: "updated", label: "Recently updated" },
  { id: "updated_asc", label: "Least recently updated" },
  { id: "created_desc", label: "Created (Newest first)" },
  { id: "created_asc", label: "Created (Oldest first)" },
  { id: "recent_used", label: "Recently used" },
  { id: "strength_asc", label: "Password strength (Weakest first)" },
  { id: "strength_desc", label: "Password strength (Strongest first)" },
  { id: "type", label: "Item type" },
]

export function AkaromiVaultView({ filter = "all", hideToolbar = false }: AkaromiVaultViewProps) {
  const router = useRouter()
  const {
    isUnlocked,
    activeFilter,
    setActiveFilter,
    ciphers,
    lockVault,
    refreshData,
    emptyTrash,
    selectedCipherId,
    setSelectedCipherId,
    searchQuery,
    setSearchQuery,
    sortOption,
    setSortOption,
    copySensitiveText,
  } = usePass()

  useEffect(() => {
    setActiveFilter(filter)
  }, [filter, setActiveFilter])

  const [isMounted, setIsMounted] = useState(false)
  useEffect(() => {
    setIsMounted(true)
  }, [])

  const [modalOpen, setModalOpen] = useState(false)
  const [editCipherId, setEditCipherId] = useState<string | null>(null)
  const [modalInitialSubtype, setModalInitialSubtype] = useState<AkaromiSubtype>("login")
  const [generatorOpen, setGeneratorOpen] = useState(false)
  const [isSyncing, setIsSyncing] = useState(false)

  const handleSync = async () => {
    setIsSyncing(true)
    try {
      await refreshData()
      toast.success("Vault synced")
    } catch {
      toast.error("Failed to sync vault")
    } finally {
      setIsSyncing(false)
    }
  }

  const openCreateModal = (subtype: AkaromiSubtype) => {
    setEditCipherId(null)
    setModalInitialSubtype(subtype)
    setModalOpen(true)
  }

  if (!isMounted) {
    return (
      <div className="flex min-h-[calc(100vh-4rem)] flex-1 items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="flex size-10 animate-pulse items-center justify-center rounded-2xl bg-(--accent)">
            <Image src="/icons/akaromi.png" alt="Akaromi" width={24} height={24} className="object-contain" />
          </div>
          <span className="animate-pulse text-xs text-(--color-dim-pastel)">Loading vault...</span>
        </div>
      </div>
    )
  }

  if (!isUnlocked) {
    return <AkaromiUnlockCard description="Enter your PIN or account password to unlock your vault." />
  }

  return (
    <div className="flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden bg-(--background) text-(--foreground)">
      <main className="mx-auto flex min-h-0 w-full max-w-[84rem] flex-1 flex-col gap-5 px-4 py-4 sm:gap-6 sm:px-6 sm:py-6 lg:px-8">
        {/* Borealis-style Header Card: Category Nav + Search Bar + Actions */}
        <Card variant="default" size="m" borderRadius="xl" className="shrink-0 gap-3 p-4 sm:p-5">
          {/* Category Pills */}
          <nav aria-label="Vault categories" className="no-scrollbar flex w-full items-center overflow-x-auto py-0.5">
            <div className="mx-auto flex w-max items-center gap-1.5">
              {VAULT_CATEGORIES.map((cat) => {
                const Icon = cat.icon
                const isActive = activeFilter === cat.id
                return (
                  <Button
                    key={cat.id}
                    type="button"
                    variant={isActive ? "primary" : "outline"}
                    size="s"
                    borderRadius="xl"
                    startIcon={<Icon className="size-3.5 shrink-0" aria-hidden="true" />}
                    onClick={() => {
                      setActiveFilter(cat.id)
                      router.push(cat.href)
                    }}
                    className={cn(
                      "shrink-0 rounded-full text-xs",
                      !isActive && "bg-(--background)/60 text-(--color-dim-pastel) hover:text-(--foreground)"
                    )}
                  >
                    {cat.label}
                  </Button>
                )
              })}
            </div>
          </nav>

          {/* Search Input + Action Buttons */}
          {!hideToolbar && (
            <div className="flex flex-wrap items-center gap-2.5">
            <InputGroup size="m" borderRadius="xl" className="min-w-[200px] flex-1">
              <InputGroupAddon align="inline-start">
                <IconSearch className="size-4" aria-hidden="true" />
              </InputGroupAddon>
              <InputGroupInput
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search in vault items..."
                className="text-xs sm:text-sm"
              />
              {searchQuery && (
                <InputGroupAddon align="inline-end">
                  <InputGroupButton type="button" variant="ghost" size="icon-xs" onClick={() => setSearchQuery("")} aria-label="Clear search">
                    <IconX className="size-3.5" aria-hidden="true" />
                  </InputGroupButton>
                </InputGroupAddon>
              )}
            </InputGroup>

            <div className="flex items-center gap-2">
              {activeFilter === "trash" && (
                <Button
                  variant="destructive"
                  size="s"
                  borderRadius="xl"
                  onClick={async () => {
                    if (confirm("Are you sure you want to permanently delete all items in the trash?")) {
                      await emptyTrash()
                    }
                  }}
                  disabled={ciphers.filter((c) => c.deletedAt !== null).length === 0}
                  startIcon={<IconTrash />}
                >
                  Empty Trash
                </Button>
              )}

              <Dropdown>
                <DropdownTrigger variant="outline" size="s" borderRadius="xl" startIcon={<IconArrowsSort />} aria-label="Sort items">
                  Sort
                </DropdownTrigger>
                <DropdownContent align="end" className="w-64">
                  <DropdownLabel>Sort By</DropdownLabel>
                  {SORT_OPTIONS.map((opt) => {
                    const isSelected = sortOption === opt.id
                    return (
                      <DropdownItem key={opt.id} onSelect={() => setSortOption(opt.id)} className="justify-between">
                        <span>{opt.label}</span>
                        {isSelected && <IconCheck className="size-3.5 shrink-0" />}
                      </DropdownItem>
                    )
                  })}
                </DropdownContent>
              </Dropdown>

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

              <Dropdown>
                <DropdownTrigger size="s" borderRadius="xl" startIcon={<IconPlus strokeWidth={2.5} />} aria-label="Add item">
                  New
                </DropdownTrigger>
                <DropdownContent align="end" className="w-48">
                  <DropdownLabel>Create New</DropdownLabel>
                  <DropdownItem onSelect={() => openCreateModal("login")}>
                    <IconUser className="size-4 shrink-0" />
                    <span>Login</span>
                  </DropdownItem>
                  <DropdownItem onSelect={() => openCreateModal("note")}>
                    <IconPencil className="size-4 shrink-0" />
                    <span>Note</span>
                  </DropdownItem>
                  <DropdownItem onSelect={() => openCreateModal("card")}>
                    <IconCreditCard className="size-4 shrink-0" />
                    <span>Credit Card</span>
                  </DropdownItem>
                  <DropdownItem onSelect={() => openCreateModal("ssh")}>
                    <IconTerminal2 className="size-4 shrink-0" />
                    <span>SSH Key</span>
                  </DropdownItem>
                  <DropdownItem onSelect={() => openCreateModal("identity")}>
                    <IconId className="size-4 shrink-0" />
                    <span>Identity</span>
                  </DropdownItem>
                  <DropdownItem onSelect={() => openCreateModal("other")}>
                    <IconDots className="size-4 shrink-0" />
                    <span>Other</span>
                  </DropdownItem>
                  <DropdownSeparator />
                  <DropdownItem onSelect={() => setGeneratorOpen(true)}>
                    <IconKey className="size-4 shrink-0" />
                    <span>Password</span>
                  </DropdownItem>
                </DropdownContent>
              </Dropdown>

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
          )}

        </Card>

        {/* Main Dual-Pane Vault Card */}
        <Card variant="default" size="m" borderRadius="xl" className="min-h-0 flex-1 gap-0 overflow-hidden p-0">
          <div className="flex min-h-0 flex-1 flex-row overflow-hidden">
            <div className={cn("h-full w-full shrink-0 flex-col overflow-hidden border-e border-(--border) sm:w-80 md:w-96 lg:w-[400px]", selectedCipherId ? "hidden sm:flex" : "flex")}>
              <PassCipherList
                onOpenNewCipher={(sub) => {
                  setEditCipherId(null)
                  if (sub) setModalInitialSubtype(sub)
                  setModalOpen(true)
                }}
              />
            </div>

            <div className={cn("h-full min-w-0 flex-1 overflow-y-auto", selectedCipherId ? "flex" : "hidden sm:flex")}>
              <PassCipherDetail
                onEditCipher={(id) => {
                  setEditCipherId(id)
                  setModalOpen(true)
                }}
                onBack={() => setSelectedCipherId(null)}
              />
            </div>
          </div>
        </Card>
      </main>

      <PassCipherModal open={modalOpen} onOpenChange={setModalOpen} editCipherId={editCipherId} initialSubtype={modalInitialSubtype} />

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
