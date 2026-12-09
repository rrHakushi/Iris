"use client"

import * as React from "react"

import { cn } from "../../lib/utils"

/**
 * Props for {@link AlertHeader}.
 */
export interface AlertHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Header content as plain text or custom React components. */
  children?: React.ReactNode
  /** Ref forwarded to the `<div>` element. */
  ref?: React.Ref<HTMLDivElement>
}

/**
 * Header slot for {@link Alert}, accepting either plain text or arbitrary React components.
 *
 * @example
 * ```tsx
 * <AlertHeader>Update available</AlertHeader>
 * ```
 */
export function AlertHeader({ className, children, ref, ...props }: AlertHeaderProps) {
  return (
    <div
      ref={ref}
      data-slot="alert-header"
      className={cn(
        "font-heading flex flex-wrap items-center gap-1.5 text-[13px] leading-snug font-semibold text-current text-start",
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}
