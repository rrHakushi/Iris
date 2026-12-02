"use client"

import dynamic from "next/dynamic"
import { useEffect, useState } from "react"

const TauriTitlebarImpl = dynamic(
  () => import("./tauri-titlebar-impl").then((m) => m.TauriTitlebarImpl),
  { ssr: false }
)

export function TauriTitlebar() {
  const [isTauri, setIsTauri] = useState(false)

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      Boolean((window as unknown as { __TAURI__?: unknown }).__TAURI__)
    ) {
      setIsTauri(true)
    }
  }, [])

  if (!isTauri) return null
  return <TauriTitlebarImpl />
}
