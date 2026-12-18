import * as React from "react"

import { IconChevronRight, IconDots } from "../../icons"
import { cn } from "../../lib/utils"

export type BreadcrumbProps = React.ComponentPropsWithoutRef<"nav">

export function Breadcrumb({ className, ...props }: BreadcrumbProps) {
  return (
    <nav
      aria-label="breadcrumb"
      data-slot="breadcrumb"
      className={className}
      {...props}
    />
  )
}

export type BreadcrumbListProps = React.ComponentPropsWithoutRef<"ol">

export function BreadcrumbList({ className, ...props }: BreadcrumbListProps) {
  return (
    <ol
      data-slot="breadcrumb-list"
      className={cn(
        "flex flex-wrap items-center gap-1.5 text-xs break-words text-(--color-grey-vibrant) sm:gap-2",
        className
      )}
      {...props}
    />
  )
}

export type BreadcrumbItemProps = React.ComponentPropsWithoutRef<"li">

export function BreadcrumbItem({ className, ...props }: BreadcrumbItemProps) {
  return (
    <li
      data-slot="breadcrumb-item"
      className={cn("inline-flex items-center gap-1.5", className)}
      {...props}
    />
  )
}

export type BreadcrumbLinkProps = React.ComponentPropsWithoutRef<"a">

export function BreadcrumbLink({ className, ...props }: BreadcrumbLinkProps) {
  return (
    <a
      data-slot="breadcrumb-link"
      className={cn(
        "transition-colors hover:text-(--foreground) focus-visible:outline-none focus-visible:shadow-(--focus-ring)",
        className
      )}
      {...props}
    />
  )
}

export type BreadcrumbPageProps = React.ComponentPropsWithoutRef<"span">

export function BreadcrumbPage({ className, ...props }: BreadcrumbPageProps) {
  return (
    <span
      data-slot="breadcrumb-page"
      role="link"
      aria-disabled="true"
      aria-current="page"
      className={cn("font-medium text-(--foreground)", className)}
      {...props}
    />
  )
}

export type BreadcrumbSeparatorProps = React.ComponentPropsWithoutRef<"li">

export function BreadcrumbSeparator({
  children,
  className,
  ...props
}: BreadcrumbSeparatorProps) {
  return (
    <li
      data-slot="breadcrumb-separator"
      role="presentation"
      aria-hidden="true"
      className={cn("[&>svg]:size-3.5", className)}
      {...props}
    >
      {children ?? <IconChevronRight />}
    </li>
  )
}

export type BreadcrumbEllipsisProps = React.ComponentPropsWithoutRef<"span">

export function BreadcrumbEllipsis({ className, ...props }: BreadcrumbEllipsisProps) {
  return (
    <span
      data-slot="breadcrumb-ellipsis"
      role="presentation"
      aria-hidden="true"
      className={cn("flex size-6 items-center justify-center [&>svg]:size-4", className)}
      {...props}
    >
      <IconDots />
      <span className="sr-only">More</span>
    </span>
  )
}
