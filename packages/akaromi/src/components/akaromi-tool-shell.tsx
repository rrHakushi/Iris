"use client"

import React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Button, Card, cn } from "@NamelessLiberty/hephaestus"
import { IconCertificate, IconCode, IconHash, IconKey, IconLock, IconTerminal2, IconTypography } from "@NamelessLiberty/hephaestus/icons"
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

export function AkaromiToolShell({ title, icon: Icon, headerActions, children }: AkaromiToolShellProps): React.JSX.Element {
  const t = useTranslations("akaromi.tools")
  const pathname = usePathname()

  return (
    <div className="min-h-0 flex h-full w-full flex-1 flex-col overflow-y-auto bg-(--background) text-(--foreground)">
      <main className="gap-5 px-4 py-4 sm:gap-6 sm:px-6 sm:py-6 lg:px-8 mx-auto flex w-full max-w-[84rem] flex-1 flex-col">
        {/* Borealis-style Top Navigation Card */}
        <Card variant="default" size="m" className="gap-3 p-4 sm:p-5">
          <nav aria-label={t("securityTools")} className="no-scrollbar py-0.5 flex w-full items-center overflow-x-auto">
            <div className="gap-1.5 mx-auto flex w-max items-center">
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
                      className={cn("text-xs shrink-0 rounded-full", !isActive && "bg-(--background)/60 text-(--color-grey-vibrant) hover:text-(--foreground)")}
                    >
                      {tool.label}
                    </Button>
                  </Link>
                )
              })}
            </div>
          </nav>

          <div className="gap-3 pt-3 flex flex-wrap items-center justify-between border-t border-(--border)/60">
            <div className="gap-3 flex items-center">
              <div className="size-9 rounded-xl flex shrink-0 items-center justify-center border border-(--border) bg-(--accent)/60 text-(--foreground)">
                <Icon className="size-4.5" />
              </div>
              <h1 className="text-lg font-bold tracking-tight font-heading text-(--foreground)">{title}</h1>
            </div>

            {headerActions && <div className="gap-2 flex items-center">{headerActions}</div>}
          </div>
        </Card>

        {children}
      </main>
    </div>
  )
}
