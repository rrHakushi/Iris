import React from "react"
import { Card, CardContent, type CardProps, cn } from "@NamelessLiberty/hephaestus"
import { AuthHeroImage, type AuthHeroImageProps } from "./auth-hero-image"

export interface AuthCardProps extends React.ComponentPropsWithoutRef<"div"> {
  children: React.ReactNode
  /** Whether to render the desktop hero column. Defaults to `true`. */
  showHero?: boolean
  /** Optional custom hero element replacing {@link AuthHeroImage}. */
  hero?: React.ReactNode
  /** Props forwarded to {@link AuthHeroImage} when using the default hero. */
  heroProps?: AuthHeroImageProps
  /** Props forwarded to the underlying Hephaestus {@link Card}. */
  cardProps?: Omit<CardProps, "children">
  /** Optional class name for {@link CardContent}. */
  contentClassName?: string
  /** Optional class name for the form/body column. */
  bodyClassName?: string
}

/**
 * Split card layout shell with configurable desktop-only lazy-loaded reactive hero stage.
 */
export function AuthCard({
  children,
  showHero = true,
  hero,
  heroProps,
  cardProps,
  contentClassName,
  bodyClassName,
  className,
  ...props
}: AuthCardProps) {
  const { className: cardClassName, ...restCardProps } = cardProps ?? {}

  return (
    <div className={cn("flex w-full flex-col gap-5", className)} {...props}>
      <Card className={cn("p-0 shadow-2xl md:min-h-[580px]", cardClassName)} {...restCardProps}>
        <CardContent
          className={cn(
            "grid p-0 md:min-h-[580px]",
            showHero && "md:grid-cols-[0.95fr_1.05fr]",
            contentClassName
          )}
        >
          {/* Start Column: Form & Flow */}
          <div className={cn("flex flex-col justify-center gap-5 p-6 sm:p-8 md:px-10 md:py-10 lg:px-12", bodyClassName)}>
            {children}
          </div>

          {/* End Column: Lazy-loaded Reactive Hero Stage (desktop only) */}
          {showHero ? (hero ?? <AuthHeroImage {...heroProps} />) : null}
        </CardContent>
      </Card>
    </div>
  )
}
