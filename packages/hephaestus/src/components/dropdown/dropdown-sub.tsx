"use client"

import * as React from "react"

import { DropdownSubContext } from "./dropdown-context"

/**
 * Props accepted by {@link DropdownSub}.
 */
export interface DropdownSubProps {
  /** Sub-trigger and sub-content children. */
  children: React.ReactNode
}

/**
 * Coordinates open/close state for a nested {@link DropdownSubTrigger} and {@link DropdownSubContent}.
 */
export function DropdownSub({ children }: DropdownSubProps) {
  const [open, setOpen] = React.useState(false)
  const subTriggerRef = React.useRef<HTMLButtonElement>(null)

  const contextValue = React.useMemo(
    () => ({ open, setOpen, subTriggerRef }),
    [open]
  )

  return (
    <DropdownSubContext.Provider value={contextValue}>
      <div
        data-slot="dropdown-sub"
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
      >
        {children}
      </div>
    </DropdownSubContext.Provider>
  )
}
