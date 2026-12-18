"use client"

import React, { useMemo } from "react"
import type { SidebarConfig } from "@/types/sidebar-config"
import {
  IconCertificate,
  IconCode,
  IconCreditCard,
  IconHash,
  IconHome,
  IconId,
  IconKey,
  IconLock,
  IconNote,
  IconShieldLock,
  IconSparkles,
  IconStar,
  IconTerminal2,
  IconTrash,
  IconTypography,
} from "@NamelessLiberty/hephaestus/icons"
import type { Session } from "@NamelessLiberty/eleuthia/context/session-context"

export function getAkaromiSidebarConfig(session: Session | null, t?: (key: string) => string): SidebarConfig {
  const tr = (key: string, fallback: string) => {
    if (!t) return fallback
    try {
      const res = t(key)
      return res && !res.includes(".") ? res : fallback
    } catch {
      return fallback
    }
  }

  return [
    // ----------------------------------------------------
    // Mobile-Only Bottom Dock (#$Phone)
    // ----------------------------------------------------
    {
      section: "#$Phone",
      dataKey: "mobile-dock",
      items: [
        {
          label: tr("home", "Home"),
          dataKey: "phone-home",
          href: "/akaromi",
          icon: <IconHome className="size-5" />,
          position: 1,
        },
        {
          label: tr("vault", "Vault"),
          dataKey: "phone-vault",
          href: "/akaromi/vault",
          icon: <IconShieldLock className="size-5" />,
          position: 2,
        },
        {
          label: tr("logins", "Logins"),
          dataKey: "phone-logins",
          href: "/akaromi/vault/logins",
          icon: <IconKey className="size-5" />,
          position: 3,
        },
        {
          label: tr("notes", "Notes"),
          dataKey: "phone-notes",
          href: "/akaromi/vault/notes",
          icon: <IconNote className="size-5" />,
          position: 4,
        },
        {
          label: tr("tools", "Tools"),
          dataKey: "phone-tools",
          href: "/akaromi/tools/password",
          icon: <IconSparkles className="size-5" />,
          position: 5,
        },
      ],
    },

    // ----------------------------------------------------
    // Home Section
    // ----------------------------------------------------
    {
      section: "",
      dataKey: "home-section",
      items: [
        {
          label: tr("home", "Home"),
          dataKey: "nav-home",
          href: "/akaromi",
          icon: <IconHome className="size-4" />,
          position: 1,
        },
      ],
    },

    // ----------------------------------------------------
    // Vault Section
    // ----------------------------------------------------
    {
      section: tr("vault", "Vault"),
      dataKey: "vault-section",
      items: [
        {
          label: tr("allItems", "All Items"),
          dataKey: "vault-all",
          href: "/akaromi/vault",
          icon: <IconShieldLock className="size-4" />,
          position: 1,
        },
        {
          label: tr("favorites", "Favorites"),
          dataKey: "vault-favorites",
          href: "/akaromi/vault/favorites",
          icon: <IconStar className="size-4" />,
          position: 2,
        },
        {
          label: tr("logins", "Logins"),
          dataKey: "vault-logins",
          href: "/akaromi/vault/logins",
          icon: <IconKey className="size-4" />,
          position: 3,
        },
        {
          label: tr("notes", "Secure Notes"),
          dataKey: "vault-notes",
          href: "/akaromi/vault/notes",
          icon: <IconNote className="size-4" />,
          position: 4,
        },
        {
          label: tr("cards", "Credit Cards"),
          dataKey: "vault-cards",
          href: "/akaromi/vault/cards",
          icon: <IconCreditCard className="size-4" />,
          position: 5,
        },
        {
          label: tr("sshKeys", "SSH Keys"),
          dataKey: "vault-ssh",
          href: "/akaromi/vault/ssh",
          icon: <IconTerminal2 className="size-4" />,
          position: 6,
        },
        {
          label: tr("identities", "Identities"),
          dataKey: "vault-identities",
          href: "/akaromi/vault/identities",
          icon: <IconId className="size-4" />,
          position: 7,
        },
        {
          label: tr("trash", "Trash"),
          dataKey: "vault-trash",
          href: "/akaromi/vault/trash",
          icon: <IconTrash className="size-4" />,
          position: 8,
        },
      ],
    },

    // ----------------------------------------------------
    // Tools Section
    // ----------------------------------------------------
    {
      section: tr("tools", "Tools"),
      dataKey: "tools-section",
      items: [
        {
          label: tr("passwordGenerator", "Password"),
          dataKey: "tool-password",
          href: "/akaromi/tools/password",
          icon: <IconKey className="size-4" />,
          position: 1,
        },
        {
          label: tr("passphraseGenerator", "Passphrase"),
          dataKey: "tool-passphrase",
          href: "/akaromi/tools/passphrase",
          icon: <IconTypography className="size-4" />,
          position: 2,
        },
        {
          label: tr("base64Tool", "Base64"),
          dataKey: "tool-base64",
          href: "/akaromi/tools/base64",
          icon: <IconCode className="size-4" />,
          position: 3,
        },
        {
          label: tr("rsaTool", "RSA"),
          dataKey: "tool-rsa",
          href: "/akaromi/tools/rsa",
          icon: <IconCertificate className="size-4" />,
          position: 4,
        },
        {
          label: tr("opensslTool", "OpenSSL"),
          dataKey: "tool-openssl",
          href: "/akaromi/tools/openssl",
          icon: <IconLock className="size-4" />,
          position: 5,
        },
        {
          label: tr("hashTool", "Hash & HMAC"),
          dataKey: "tool-hash",
          href: "/akaromi/tools/hash",
          icon: <IconHash className="size-4" />,
          position: 6,
        },
        {
          label: tr("sshTool", "SSH Key"),
          dataKey: "tool-ssh",
          href: "/akaromi/tools/ssh",
          icon: <IconTerminal2 className="size-4" />,
          position: 7,
        },
      ],
    },
  ]
}

export function useAkaromiSidebarConfig(session: Session | null): SidebarConfig {
  return useMemo(() => getAkaromiSidebarConfig(session), [session])
}

// Aliases for backwards compatibility
export const getPassSidebarConfig = getAkaromiSidebarConfig
export const usePassSidebarConfig = useAkaromiSidebarConfig
