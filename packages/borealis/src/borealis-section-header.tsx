import * as React from "react"
import { Badge, Button, cn } from "@NamelessLiberty/hephaestus"
import { IconChevronDown, IconChevronRight } from "@NamelessLiberty/hephaestus/icons"

export interface BorealisSectionHeaderProps {
  title: React.ReactNode
  count?: number | string
  icon?: React.ComponentType<{ className?: string }>
  isCollapsed?: boolean
  onToggle?: () => void
  actions?: React.ReactNode
  className?: string
  headerClassName?: string
  buttonClassName?: string
  children?: React.ReactNode
}

/**
 * Collapsible section header / dropdown used across Borealis list pages and homepage.
 * Styled with Hephaestus surface, frost, and typography tokens.
 */
export function BorealisSectionHeader({ title, count, icon: Icon, isCollapsed = false, onToggle, actions, className, headerClassName, buttonClassName, children }: BorealisSectionHeaderProps) {
  const header = (
    <div className={cn("pb-2.5 flex items-center justify-between border-b border-(--border) select-none", headerClassName)}>
      <Button
        type="button"
        variant="ghost"
        size="s"
        onClick={onToggle}
        aria-expanded={!isCollapsed}
        className={cn("group gap-2.5 px-1 py-1 text-sm font-bold tracking-tight h-auto text-start font-heading text-(--foreground) hover:bg-transparent", buttonClassName)}
      >
        <span className="size-6 flex items-center justify-center rounded-(--radius-md) border border-(--frost-border) bg-(--frost-bg) text-grey-vibrant [backdrop-filter:blur(var(--frost-blur))] transition-colors group-hover:text-(--foreground)">
          {isCollapsed ? <IconChevronRight className="size-3.5" /> : <IconChevronDown className="size-3.5" />}
        </span>
        {Icon && <Icon className="size-4 shrink-0 text-primary-vibrant" />}
        <span>{title}</span>
        {count !== undefined && (
          <Badge variant="outline" size="xs" effect="frost" className="font-mono tabular-nums">
            {count}
          </Badge>
        )}
      </Button>

      {actions && <div className="gap-2 flex shrink-0 items-center">{actions}</div>}
    </div>
  )

  if (children !== undefined) {
    return (
      <div className={cn("gap-3 flex flex-col", className)}>
        {header}
        {!isCollapsed && children}
      </div>
    )
  }

  return header
}

export const BorealisSectionDropdown = BorealisSectionHeader
