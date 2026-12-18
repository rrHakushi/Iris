"use client"

import * as React from "react"

import { IconCheck, IconChevronRight } from "../../icons"
import { cn } from "../../lib/utils"

interface ContextMenuContextValue {
  open: boolean
  position: { x: number; y: number }
  openAt: (x: number, y: number) => void
  close: () => void
}

const ContextMenuContext = React.createContext<ContextMenuContextValue | null>(null)
const ContextMenuSubContext = React.createContext<{ open: boolean; setOpen: (o: boolean) => void } | null>(null)

export interface ContextMenuProps {
  children?: React.ReactNode
}

export function ContextMenu({ children }: ContextMenuProps) {
  const [open, setOpen] = React.useState(false)
  const [position, setPosition] = React.useState({ x: 0, y: 0 })

  const openAt = React.useCallback((x: number, y: number) => {
    setPosition({ x, y })
    setOpen(true)
  }, [])

  const close = React.useCallback(() => setOpen(false), [])

  React.useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false)
    }
    const onPointer = (e: PointerEvent) => {
      if (!(e.target as HTMLElement)?.closest?.("[data-slot=context-menu-content]")) {
        setOpen(false)
      }
    }
    window.addEventListener("keydown", onKey)
    window.addEventListener("pointerdown", onPointer)
    return () => {
      window.removeEventListener("keydown", onKey)
      window.removeEventListener("pointerdown", onPointer)
    }
  }, [open])

  return (
    <ContextMenuContext.Provider value={{ open, position, openAt, close }}>
      {children}
    </ContextMenuContext.Provider>
  )
}

export type ContextMenuTriggerProps = React.HTMLAttributes<HTMLDivElement>

export function ContextMenuTrigger({
  onContextMenu,
  children,
  ...props
}: ContextMenuTriggerProps) {
  const ctx = React.useContext(ContextMenuContext)
  return (
    <div
      data-slot="context-menu-trigger"
      onContextMenu={(e) => {
        e.preventDefault()
        ctx?.openAt(e.clientX, e.clientY)
        onContextMenu?.(e)
      }}
      {...props}
    >
      {children}
    </div>
  )
}

export type ContextMenuContentProps = React.HTMLAttributes<HTMLDivElement>

export function ContextMenuContent({ className, style, ...props }: ContextMenuContentProps) {
  const ctx = React.useContext(ContextMenuContext)
  if (!ctx?.open) return null

  return (
    <div
      role="menu"
      data-slot="context-menu-content"
      style={{
        position: "fixed",
        left: ctx.position.x,
        top: ctx.position.y,
        ...style,
      }}
      className={cn(
        "z-50 min-w-40 rounded-(--radius-md) border border-(--border) bg-(--surface) p-1 text-xs text-(--foreground) shadow-(--shadow-lg)",
        className
      )}
      {...props}
    />
  )
}

export interface ContextMenuItemProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  inset?: boolean
  variant?: "default" | "destructive"
}

export function ContextMenuItem({
  inset,
  variant = "default",
  className,
  onClick,
  ...props
}: ContextMenuItemProps) {
  const ctx = React.useContext(ContextMenuContext)
  return (
    <button
      type="button"
      role="menuitem"
      data-slot="context-menu-item"
      data-inset={inset}
      data-variant={variant}
      onClick={(e) => {
        onClick?.(e)
        ctx?.close()
      }}
      className={cn(
        "flex w-full items-center gap-2 rounded-(--radius-sm) px-2 py-1.5 text-start text-xs outline-none transition-colors hover:bg-(--accent) disabled:pointer-events-none disabled:opacity-50 data-[inset=true]:ps-7 data-[variant=destructive]:text-(--color-negative-vibrant)",
        className
      )}
      {...props}
    />
  )
}

export function ContextMenuGroup(props: React.HTMLAttributes<HTMLDivElement>) {
  return <div role="group" data-slot="context-menu-group" {...props} />
}

export function ContextMenuLabel({
  inset,
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { inset?: boolean }) {
  return (
    <div
      data-slot="context-menu-label"
      data-inset={inset}
      className={cn(
        "px-2 py-1 text-xs font-medium text-(--color-grey-vibrant) data-[inset=true]:ps-7",
        className
      )}
      {...props}
    />
  )
}

export function ContextMenuSeparator({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      role="separator"
      data-slot="context-menu-separator"
      className={cn("-mx-1 my-1 h-px bg-(--border)", className)}
      {...props}
    />
  )
}

export function ContextMenuShortcut({
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      data-slot="context-menu-shortcut"
      className={cn("ms-auto text-[11px] tracking-widest text-(--color-grey-vibrant)", className)}
      {...props}
    />
  )
}

export function ContextMenuSub({ children }: { children?: React.ReactNode }) {
  const [open, setOpen] = React.useState(false)
  return (
    <ContextMenuSubContext.Provider value={{ open, setOpen }}>
      <div
        className="relative"
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
      >
        {children}
      </div>
    </ContextMenuSubContext.Provider>
  )
}

export function ContextMenuSubTrigger({
  inset,
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { inset?: boolean }) {
  return (
    <div
      data-slot="context-menu-sub-trigger"
      data-inset={inset}
      className={cn(
        "flex cursor-default items-center rounded-(--radius-sm) px-2 py-1.5 text-xs select-none hover:bg-(--accent) data-[inset=true]:ps-7",
        className
      )}
      {...props}
    >
      {children}
      <IconChevronRight className="ms-auto size-3.5" />
    </div>
  )
}

export function ContextMenuSubContent({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  const sub = React.useContext(ContextMenuSubContext)
  if (!sub?.open) return null
  return (
    <div
      data-slot="context-menu-sub-content"
      className={cn(
        "absolute start-full top-0 z-50 ms-1 min-w-36 rounded-(--radius-md) border border-(--border) bg-(--surface) p-1 text-xs shadow-(--shadow-lg)",
        className
      )}
      {...props}
    />
  )
}

export function ContextMenuCheckboxItem({
  checked,
  className,
  children,
  ...props
}: ContextMenuItemProps & { checked?: boolean }) {
  return (
    <ContextMenuItem className={cn("pe-7", className)} {...props}>
      <span className="flex size-3.5 items-center justify-center">
        {checked && <IconCheck className="size-3.5" />}
      </span>
      {children}
    </ContextMenuItem>
  )
}
