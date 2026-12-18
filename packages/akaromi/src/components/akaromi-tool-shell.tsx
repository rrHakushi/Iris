"use client"

import React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Button, Card, cn } from "@NamelessLiberty/hephaestus"
import {
  IconCertificate,
  IconCode,
  IconHash,
  IconKey,
  IconLock,
  IconTerminal2,
  IconTypography,
} from "@NamelessLiberty/hephaestus/icons"
import { useTranslations } from "next-intl"

export const AKAROMI_TOOLS = [
  { id: "password", label: "Password", href: "/akaromi/tools/password", icon: IconKey },
  { id: "passphrase", label: "Passphrase", href: "/akaromi/tools/passphrase", icon: IconTypography },
  { id: "base64", label: "Base64", href: "/akaromi/tools/base64", icon: IconCode },
  { id: "rsa", label: "RSA", href: "/akaromi/tools/rsa", icon: IconCertificate },
  { id: "openssl", label: "OpenSSL", href: "/akaromi/tools/openssl", icon: IconLock },
  { id: "hash", label: "Hash & HMAC", href: "/akaromi/tools/hash", icon: IconHash },
  { id: "ssh", label: "SSH Key", href: "/akaromi/tools/ssh", icon: IconTerminal2 },
] as const

export interface AkaromiToolShellProps {
  title: string
  description?: string
  icon: React.ComponentType<{ className?: string }>
  headerActions?: React.ReactNode
  children: React.ReactNode
}

export function AkaromiToolShell({
  title,
  icon: Icon,
  headerActions,
  children,
}: AkaromiToolShellProps): React.JSX.Element {
  const t = useTranslations("akaromi.tools")
  const pathname = usePathname()

  return (
    <div className="flex h-full min-h-0 w-full flex-1 flex-col overflow-y-auto bg-(--background) text-(--foreground)">
      <main className="mx-auto flex w-full max-w-[84rem] flex-1 flex-col gap-5 px-4 py-4 sm:gap-6 sm:px-6 sm:py-6 lg:px-8">
        {/* Borealis-style Top Navigation Card */}
        <Card variant="default" size="m" className="gap-3 p-4 sm:p-5">
          <nav aria-label={t("securityTools")} className="no-scrollbar flex w-full items-center overflow-x-auto py-0.5">
            <div className="mx-auto flex w-max items-center gap-1.5">
              {AKAROMI_TOOLS.map((tool) => {
                const ToolIcon = tool.icon
                const isActive = pathname === tool.href
                return (
                  <Link key={tool.id} href={tool.href}>
                    <Button
                      type="button"
                      variant={isActive ? "primary" : "outline"}
                      size="s"
                      startIcon={<ToolIcon className="size-3.5 shrink-0" aria-hidden="true" />}
                      className={cn(
                        "shrink-0 rounded-full text-xs",
                        !isActive && "bg-(--background)/60 text-(--color-grey-vibrant) hover:text-(--foreground)"
                      )}
                    >
                      {tool.label}
                    </Button>
                  </Link>
                )
              })}
            </div>
          </nav>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-(--border)/60 pt-3">
            <div className="flex items-center gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-(--border) bg-(--accent)/60 text-(--foreground)">
                <Icon className="size-4.5" />
              </div>
              <h1 className="font-heading text-lg font-bold tracking-tight text-(--foreground)">{title}</h1>
            </div>

            {headerActions && <div className="flex items-center gap-2">{headerActions}</div>}
          </div>
        </Card>

        {children}
      </main>
    </div>
  )
}
