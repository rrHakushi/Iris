"use client"

import React from "react"
import { usePass } from "@NamelessLiberty/akaromi/context/pass-context"
import {
  Badge,
  Button,
  Text,
  cn,
} from "@NamelessLiberty/hephaestus"
import {
  IconClock,
  IconCopy,
  IconCreditCard,
  IconFingerprint,
  IconKey,
  IconSearch,
  IconStar,
  IconStarFilled,
} from "@NamelessLiberty/hephaestus/icons"
import { generateTotpCode } from "@NamelessLiberty/akaromi/lib/pass-totp"
import { calculatePasswordEntropy } from "@NamelessLiberty/akaromi/lib/pass-generator"
import type {
  AkaromiSubtype,
  DecryptedCardData,
  DecryptedIdentityData,
  DecryptedLoginData,
  DecryptedNoteData,
  DecryptedSshKeyData,
  PassSortOption,
} from "@NamelessLiberty/akaromi/lib/pass-types"
import { CipherIcon } from "./pass-cipher-icon"
import { useTranslations } from "next-intl"

export function PassCipherList({ onOpenNewCipher: _onOpenNewCipher }: { onOpenNewCipher: (initialSubtype?: AkaromiSubtype) => void }) {
  const tUi = useTranslations("akaromi.cipher")
  const {
    ciphers,
    selectedCipherId,
    setSelectedCipherId,
    activeFilter,
    searchQuery,
    sortOption,
    toggleFavorite,
    copySensitiveText,
  } = usePass()

  const isTrashView = activeFilter === "trash"

  let filtered = ciphers.filter((c) => {
    if (isTrashView) return c.deletedAt !== null
    if (c.deletedAt !== null) return false

    const subtype = c.data?.itemType || (c.type === "SSH_KEY" ? "ssh" : "login")
    if (activeFilter === "favorites") return c.favorite
    if (activeFilter === "logins") return subtype === "login"
    if (activeFilter === "notes") return subtype === "note"
    if (activeFilter === "cards") return subtype === "card"
    if (activeFilter === "ssh") return subtype === "ssh"
    if (activeFilter === "identities") return subtype === "identity"
    return true
  })

  if (searchQuery.trim()) {
    const tokens = (searchQuery.trim().match(/(?:[^\s"]+|"[^"]*")+/g) || [])
      .map((t) => t.replace(/^"(.*)"$/, "$1").toLowerCase())
      .filter(Boolean)

    const matchesPattern = (haystack: string, pattern: string): boolean => {
      if (!pattern) return true
      if (!pattern.includes("*")) return haystack.includes(pattern)
      const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")
      return new RegExp(escaped).test(haystack)
    }

    filtered = filtered.filter((c) => {
      const subtype = c.data?.itemType || (c.type === "SSH_KEY" ? "ssh" : "login")
      const title = (c.title || "").toLowerCase()
      const notes = ((c.data as any)?.notes || "").toLowerCase()

      let username = ""
      let email = ""
      let uris: string[] = []

      if (subtype === "login") {
        const d = c.data as DecryptedLoginData
        username = (d.username || "").toLowerCase()
        email = (d.email || "").toLowerCase()
        uris = (d.uris || []).map((u) => u.uri.toLowerCase())
        if (d.passkey?.rpId) uris.push(d.passkey.rpId.toLowerCase())
      } else if (subtype === "identity") {
        const d = c.data as DecryptedIdentityData
        username = (d.fullName || "").toLowerCase()
        email = (d.email || "").toLowerCase()
      } else if (subtype === "card") {
        const d = c.data as DecryptedCardData
        username = (d.cardHolder || "").toLowerCase()
      }

      const cardNumber = subtype === "card" ? ((c.data as DecryptedCardData).cardNumber || "").toLowerCase() : ""
      const fingerprint = subtype === "ssh" ? ((c.data as DecryptedSshKeyData).fingerprint || "").toLowerCase() : ""

      return tokens.every((tok) => {
        if (tok.startsWith("user:") || tok.startsWith("username:")) {
          return matchesPattern(username, tok.replace(/^user(name)?:/, ""))
        }
        if (tok.startsWith("email:")) {
          const v = tok.replace(/^email:/, "")
          return matchesPattern(email, v) || matchesPattern(username, v)
        }
        if (tok.startsWith("domain:") || tok.startsWith("url:") || tok.startsWith("host:")) {
          const v = tok.replace(/^(domain|url|host):/, "")
          return !v || uris.some((u) => matchesPattern(u, v))
        }
        if (tok.startsWith("title:")) {
          return matchesPattern(title, tok.replace(/^title:/, ""))
        }
        if (tok.startsWith("note:") || tok.startsWith("notes:")) {
          return matchesPattern(notes, tok.replace(/^notes?:/, ""))
        }

        return (
          matchesPattern(title, tok) ||
          matchesPattern(username, tok) ||
          matchesPattern(email, tok) ||
          uris.some((u) => matchesPattern(u, tok)) ||
          matchesPattern(notes, tok) ||
          (cardNumber ? matchesPattern(cardNumber, tok) : false) ||
          (fingerprint ? matchesPattern(fingerprint, tok) : false)
        )
      })
    })
  }

  const getPasswordScore = (c: (typeof filtered)[number]): number => {
    const subtype = c.data?.itemType || (c.type === "SSH_KEY" ? "ssh" : "login")
    if (subtype !== "login") return -1
    const pwd = (c.data as DecryptedLoginData)?.password
    if (!pwd) return -1
    return calculatePasswordEntropy(pwd).score100
  }

  const sorted = [...filtered].sort((a, b) => {
    switch (sortOption) {
      case "title_asc":
        return a.title.localeCompare(b.title, undefined, { sensitivity: "base" })
      case "title_desc":
        return b.title.localeCompare(a.title, undefined, { sensitivity: "base" })
      case "favorites_first":
        if (a.favorite !== b.favorite) return a.favorite ? -1 : 1
        return a.title.localeCompare(b.title, undefined, { sensitivity: "base" })
      case "updated":
      case "recent_used":
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      case "updated_asc":
        return new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime()
      case "created_desc":
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      case "created_asc":
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      case "strength_asc": {
        const sa = getPasswordScore(a)
        const sb = getPasswordScore(b)
        if (sa === -1 && sb === -1) return a.title.localeCompare(b.title, undefined, { sensitivity: "base" })
        if (sa === -1) return 1
        if (sb === -1) return -1
        return sa - sb
      }
      case "strength_desc": {
        const sa = getPasswordScore(a)
        const sb = getPasswordScore(b)
        if (sa === -1 && sb === -1) return a.title.localeCompare(b.title, undefined, { sensitivity: "base" })
        if (sa === -1) return 1
        if (sb === -1) return -1
        return sb - sa
      }
      case "type": {
        const ta = a.data?.itemType || (a.type === "SSH_KEY" ? "ssh" : "login")
        const tb = b.data?.itemType || (b.type === "SSH_KEY" ? "ssh" : "login")
        const cmp = ta.localeCompare(tb)
        return cmp !== 0 ? cmp : a.title.localeCompare(b.title, undefined, { sensitivity: "base" })
      }
      default:
        return 0
    }
  })

  const handleCopyTotp = (e: React.MouseEvent, secret: string) => {
    e.stopPropagation()
    copySensitiveText(generateTotpCode(secret), "TOTP Code")
  }

  return (
    <div className="flex h-full min-w-0 flex-1 flex-col">
      {/* List Content */}
      <div className="flex-1 divide-y divide-(--border)/40 overflow-y-auto">
        {sorted.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center p-6 text-center">
            <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-(--accent)/50">
              <IconSearch className="size-6 text-(--color-grey-vibrant)" />
            </div>
            <Text size="s" weight="semibold">
              No items found
            </Text>
            <Text size="xs" color="muted" className="mt-1">
              {isTrashView ? "Your trash is completely clean." : "Create your first item or adjust your search filter."}
            </Text>
          </div>
        ) : (
          sorted.map((item) => {
            const isSelected = selectedCipherId === item.id
            const subtype = item.data?.itemType || (item.type === "SSH_KEY" ? "ssh" : "login")

            let subtitle = ""
            let hasPassword = false
            let hasTotp = false
            let totpSecret = ""
            let hasPasskey = false
            let passwordStr = ""
            let usernameStr = ""
            let cardNumberStr = ""

            if (subtype === "login") {
              const d = item.data as DecryptedLoginData
              subtitle = d.username || d.email || "No username"
              usernameStr = d.username || d.email || ""
              passwordStr = d.password || ""
              hasPassword = Boolean(d.password)
              hasTotp = Boolean(d.totpSecret)
              totpSecret = d.totpSecret || ""
              hasPasskey = Boolean(d.passkey)
            } else if (subtype === "note") {
              const d = item.data as DecryptedNoteData
              subtitle = d.notes ? d.notes.slice(0, 32) : "Secure Note"
            } else if (subtype === "card") {
              const d = item.data as DecryptedCardData
              subtitle = d.cardNumber ? `•••• ${d.cardNumber.slice(-4)}` : d.cardHolder || "Payment Card"
              cardNumberStr = d.cardNumber || ""
            } else if (subtype === "ssh") {
              const d = item.data as DecryptedSshKeyData
              subtitle = `${d.keyType} • ${d.fingerprint || "SSH Key"}`
            } else if (subtype === "identity") {
              const d = item.data as DecryptedIdentityData
              subtitle = d.fullName || d.email || "Personal Identity"
            } else {
              subtitle = "Custom Fields"
            }

            return (
              <div
                key={item.id}
                onClick={() => setSelectedCipherId(item.id)}
                className={cn(
                  "group flex cursor-pointer items-center justify-between p-3.5 transition-colors",
                  isSelected ? "border-s-2 border-s-(--color-primary-vibrant) bg-(--accent)/60" : "hover:bg-(--accent)/35"
                )}
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <CipherIcon item={item} size="md" />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <Text size="s" weight="semibold" truncate>
                        {item.title}
                      </Text>

                      {hasTotp && (
                        <Badge variant="secondary" size="xs">
                          2FA
                        </Badge>
                      )}

                      {hasPasskey && (
                        <Badge variant="outline" size="xs">
                          <IconFingerprint />
                          <span>{tUi("passkey")}</span>
                        </Badge>
                      )}
                    </div>
                    <Text size="xs" color="muted" truncate className="mt-0.5">
                      {subtitle}
                    </Text>
                  </div>
                </div>

                <div className="flex items-center gap-1 ps-2">
                  {!isTrashView && (
                    <>
                      <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                        {usernameStr && (
                          <Button
                            variant="ghost"
                            size="xs"
                            iconOnly
                            onClick={(e) => {
                              e.stopPropagation()
                              copySensitiveText(usernameStr, "Username")
                            }}
                            aria-label={tUi("copyUsername")}
                          >
                            <IconCopy />
                          </Button>
                        )}
                        {hasPassword && (
                          <Button
                            variant="ghost"
                            size="xs"
                            iconOnly
                            onClick={(e) => {
                              e.stopPropagation()
                              copySensitiveText(passwordStr, "Password")
                            }}
                            aria-label={tUi("copyPassword")}
                          >
                            <IconKey />
                          </Button>
                        )}
                        {cardNumberStr && (
                          <Button
                            variant="ghost"
                            size="xs"
                            iconOnly
                            onClick={(e) => {
                              e.stopPropagation()
                              copySensitiveText(cardNumberStr, "Card Number")
                            }}
                            aria-label={tUi("copyCardNumber")}
                          >
                            <IconCreditCard />
                          </Button>
                        )}
                        {hasTotp && (
                          <Button variant="ghost" size="xs" iconOnly onClick={(e) => handleCopyTotp(e, totpSecret)} aria-label={tUi("copyTotp")}>
                            <IconClock />
                          </Button>
                        )}
                      </div>

                      <Button
                        variant="ghost"
                        size="xs"
                        iconOnly
                        onClick={(e) => {
                          e.stopPropagation()
                          toggleFavorite(item.id)
                        }}
                        aria-label={item.favorite ? "Remove from favorites" : "Add to favorites"}
                      >
                        {item.favorite ? (
                          <IconStarFilled className="text-(--color-warning-vibrant)" />
                        ) : (
                          <IconStar className="opacity-40 group-hover:opacity-100" />
                        )}
                      </Button>
                    </>
                  )}
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
