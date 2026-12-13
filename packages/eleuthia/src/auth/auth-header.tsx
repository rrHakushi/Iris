import React from "react"
import { Badge, type BadgeProps, cn } from "@NamelessLiberty/hephaestus"
import { IconShieldLock } from "@NamelessLiberty/hephaestus/icons"

export interface AuthHeaderProps {
  title: string
  description: string
  badgeText?: string
  badgeIcon?: React.ReactNode
  badgeProps?: Omit<BadgeProps, "children">
  className?: string
  titleClassName?: string
  descriptionClassName?: string
}

/**
 * Header for authentication cards and pages.
 */
export function AuthHeader({
  title,
  description,
  badgeText,
  badgeIcon,
  badgeProps,
  className,
  titleClassName,
  descriptionClassName,
}: AuthHeaderProps) {
  return (
    <div className={cn("flex flex-col items-start gap-2 text-start", className)}>
      {badgeText && (
        <Badge variant="outline" {...badgeProps}>
          {badgeIcon ?? <IconShieldLock />}
          <span>{badgeText}</span>
        </Badge>
      )}
      <div className="space-y-1">
        <h1 className={cn("text-2xl font-semibold tracking-tight text-(--foreground) sm:text-3xl", titleClassName)}>
          {title}
        </h1>
        <p
          className={cn(
            "text-xs leading-relaxed text-balance text-(--color-grey-vibrant) sm:text-sm",
            descriptionClassName
          )}
        >
          {description}
        </p>
      </div>
    </div>
  )
}
