import * as React from "react"

import { cn } from "../../lib/utils"

export type KbdProps = React.HTMLAttributes<HTMLElement>

export function Kbd({ className, ...props }: KbdProps) {
  return (
    <kbd
      data-slot="kbd"
      className={cn(
        "pointer-events-none inline-flex h-5 w-fit min-w-5 items-center justify-center gap-1 rounded-(--radius-sm) border border-(--border) bg-(--accent) px-1 font-sans text-xs font-medium text-(--color-grey-vibrant) select-none [&_svg:not([class*='size-'])]:size-3",
        className
      )}
      {...props}
    />
  )
}

export type KbdGroupProps = React.HTMLAttributes<HTMLElement>

export function KbdGroup({ className, ...props }: KbdGroupProps) {
  return (
    <kbd
      data-slot="kbd-group"
      className={cn("inline-flex items-center gap-1", className)}
      {...props}
    />
  )
}
