import * as React from "react"

import { cn } from "../../lib/utils"

export interface MessageProps extends React.HTMLAttributes<HTMLDivElement> {
  align?: "start" | "end"
}

export function Message({ className, align = "start", ...props }: MessageProps) {
  return (
    <div
      data-slot="message"
      data-align={align}
      className={cn(
        "flex w-full gap-3",
        align === "end" ? "flex-row-reverse text-end" : "flex-row",
        className
      )}
      {...props}
    />
  )
}

export type MessageGroupProps = React.HTMLAttributes<HTMLDivElement>

export function MessageGroup({ className, ...props }: MessageGroupProps) {
  return (
    <div
      data-slot="message-group"
      className={cn("flex flex-col gap-3", className)}
      {...props}
    />
  )
}

export type MessageAvatarProps = React.HTMLAttributes<HTMLDivElement>

export function MessageAvatar({ className, ...props }: MessageAvatarProps) {
  return (
    <div
      data-slot="message-avatar"
      className={cn("shrink-0 pt-0.5", className)}
      {...props}
    />
  )
}

export type MessageContentProps = React.HTMLAttributes<HTMLDivElement>

export function MessageContent({ className, ...props }: MessageContentProps) {
  return (
    <div
      data-slot="message-content"
      className={cn("flex min-w-0 flex-1 flex-col gap-1", className)}
      {...props}
    />
  )
}

export type MessageHeaderProps = React.HTMLAttributes<HTMLDivElement>

export function MessageHeader({ className, ...props }: MessageHeaderProps) {
  return (
    <div
      data-slot="message-header"
      className={cn("flex items-center gap-2 text-xs text-(--color-grey-vibrant)", className)}
      {...props}
    />
  )
}

export type MessageFooterProps = React.HTMLAttributes<HTMLDivElement>

export function MessageFooter({ className, ...props }: MessageFooterProps) {
  return (
    <div
      data-slot="message-footer"
      className={cn("flex items-center gap-2 text-[11px] text-(--color-grey-vibrant)", className)}
      {...props}
    />
  )
}
