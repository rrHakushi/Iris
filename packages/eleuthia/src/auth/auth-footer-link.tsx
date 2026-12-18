import React from "react"
import Link from "next/link"
import { FieldDescription, cn } from "@NamelessLiberty/hephaestus"

export interface AuthFooterLinkProps {
  promptText: string
  linkText: string
  href: string
  className?: string
  linkClassName?: string
}

/**
 * Footer prompt and navigation link for authentication cards.
 */
export function AuthFooterLink({ promptText, linkText, href, className, linkClassName }: AuthFooterLinkProps) {
  return (
    <FieldDescription className={cn("pt-3.5 text-xs sm:text-sm border-t border-(--border)/50 text-center text-(--color-grey-vibrant)", className)}>
      <span className="inline-block">{promptText}</span>{" "}
      <Link href={href} className={cn("font-semibold whitespace-nowrap text-(--foreground) underline decoration-(--border) underline-offset-4 transition-colors hover:decoration-(--foreground)", linkClassName)}>
        {linkText}
      </Link>
    </FieldDescription>
  )
}
