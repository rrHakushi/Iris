import React, { useEffect } from "react"
import { setExtPathname, usePathname } from "../../../shims/next-navigation"
import PasswordToolPage from "@akaromi-tools/password/page"
import PassphraseToolPage from "@akaromi-tools/passphrase/page"
import Base64ToolPage from "@akaromi-tools/base64/page"
import RsaToolPage from "@akaromi-tools/rsa/page"
import OpenSslToolPage from "@akaromi-tools/openssl/page"
import HashToolPage from "@akaromi-tools/hash/page"
import SshToolPage from "@akaromi-tools/ssh/page"

const TOOL_ROUTES = [
  { path: "/akaromi/tools/password", Comp: PasswordToolPage },
  { path: "/akaromi/tools/passphrase", Comp: PassphraseToolPage },
  { path: "/akaromi/tools/base64", Comp: Base64ToolPage },
  { path: "/akaromi/tools/rsa", Comp: RsaToolPage },
  { path: "/akaromi/tools/openssl", Comp: OpenSslToolPage },
  { path: "/akaromi/tools/hash", Comp: HashToolPage },
  { path: "/akaromi/tools/ssh", Comp: SshToolPage },
] as const

export function ToolsView() {
  const pathname = usePathname()
  const matched = TOOL_ROUTES.find((r) => pathname.startsWith(r.path))
  const activeRoute = matched || TOOL_ROUTES[0]
  const ActiveComp = activeRoute.Comp

  useEffect(() => {
    if (!matched) {
      setExtPathname(TOOL_ROUTES[0].path)
    }
  }, [matched])

  return (
    <div className="akaromi-ext-tools flex flex-1 flex-col overflow-y-auto">
      <ActiveComp />
    </div>
  )
}
