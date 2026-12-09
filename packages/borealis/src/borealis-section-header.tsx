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
export function BorealisSectionHeader({
  title,
  count,
  icon: Icon,
  isCollapsed = false,
  onToggle,
  actions,
  className,
  headerClassName,
  buttonClassName,
  children,
}: BorealisSectionHeaderProps) {
  const header = (
    <div className={cn("flex items-center justify-between border-b border-(--border) pb-2.5 select-none", headerClassName)}>
      <Button
        type="button"
        variant="ghost"
        size="s"
        onClick={onToggle}
        aria-expanded={!isCollapsed}
        className={cn(
          "group h-auto gap-2.5 px-1 py-1 text-start font-heading text-sm font-bold tracking-tight text-(--foreground) hover:bg-transparent",
          buttonClassName
        )}
      >
        <span className="flex size-6 items-center justify-center rounded-(--radius-md) border border-(--frost-border) bg-(--frost-bg) text-muted-foreground transition-colors group-hover:text-(--foreground) [backdrop-filter:blur(var(--frost-blur))]">
          {isCollapsed ? <IconChevronRight className="size-3.5" /> : <IconChevronDown className="size-3.5" />}
        </span>
        {Icon && <Icon className="size-4 shrink-0 text-primary" />}
        <span>{title}</span>
        {count !== undefined && (
          <Badge variant="outline" size="xs" effect="frost" borderRadius="full" className="font-mono tabular-nums">
            {count}
          </Badge>
        )}
      </Button>

      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  )

  if (children !== undefined) {
    return (
      <div className={cn("flex flex-col gap-3", className)}>
        {header}
        {!isCollapsed && children}
      </div>
    )
  }

  return header
}

export const BorealisSectionDropdown = BorealisSectionHeader
