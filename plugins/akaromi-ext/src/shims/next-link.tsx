import React from "react"
import { setExtPathname } from "./next-navigation"

export interface LinkProps extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  href: string | { pathname?: string }
  children?: React.ReactNode
}

export default function Link({ href, children, onClick, ...rest }: LinkProps) {
  const resolved = typeof href === "string" ? href : href?.pathname || "#"
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e)
    if (!e.defaultPrevented && resolved.startsWith("/") && (!rest.target || rest.target === "_self")) {
      e.preventDefault()
      setExtPathname(resolved)
    }
  }
  return (
    <a href={resolved} onClick={handleClick} {...rest}>
      {children}
    </a>
  )
}
