"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { ThemeProvider } from "next-themes"
import { RouterProvider } from "react-aria-components"
import { SessionProvider, useSession } from "@NamelessLiberty/eleuthia/context/session-context"
import { IrisSidebarProvider } from "@/components/navigation/sidebar-provider"
import { UserProvider, useUser } from "@NamelessLiberty/eleuthia/context/user-context"
import { EncryptionProvider } from "@NamelessLiberty/akaromi/context/encryption-context"
import { WebSocketProvider, useWebSocket } from "@NamelessLiberty/iris/context/websocket-context"
import { NotificationProvider } from "@NamelessLiberty/eleuthia/context/notification-context"
import { GlobalMediaPlayerProvider } from "@NamelessLiberty/borealis/library/global-media-player-provider"
import { AlertBus, AlertBusProvider } from "@NamelessLiberty/hephaestus"
import { LastAppTracker } from "@/components/navigation/last-app-tracker"
import { applyLockZoom, getLockZoomEnabled } from "@/lib/viewport-zoom-lock"

import dynamic from "next/dynamic"

const IrisDevTools = process.env.NODE_ENV === "development" ? dynamic(() => import("@NamelessLiberty/iris").then((m) => m.IrisDevTools), { ssr: false }) : () => null

function IrisDevToolsBridge() {
  const { data: session, status: authStatus, update: updateSession } = useSession()
  const { user, refetchUser } = useUser()
  const ws = useWebSocket()

  if (process.env.NODE_ENV !== "development") return null

  return (
    <IrisDevTools
      appState={{
        session,
        authStatus,
        onRefreshSession: () => {
          void updateSession()
        },
        user,
        onRefreshUser: () => {
          void refetchUser()
        },
        wsConnected: ws.isConnected,
        onReconnectWs: () => ws.reconnect(),
      }}
    />
  )
}

declare module "react-aria-components" {
  interface RouterConfig {
    routerOptions: NonNullable<Parameters<ReturnType<typeof useRouter>["push"]>[1]>
  }
}

if (typeof window !== "undefined") {
  ;(window as any).__IRIS_API_URL__ = `${window.location.origin}/elysia`
}

// Suppress false-positive React 19 / Next.js 16 warnings from browser extension attribute injection
if (typeof window !== "undefined" && process.env.NODE_ENV === "development") {
  const origError = console.error
  console.error = (...args: unknown[]) => {
    const firstArg = typeof args[0] === "string" ? args[0] : ""
    if (firstArg.includes("data-akaromi-attached") || firstArg.includes("akaromi") || firstArg.includes("Encountered a script tag while rendering React component")) {
      return
    }
    origError.apply(console, args)
  }
}

function SessionWebSocketProvider({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession()
  return (
    <WebSocketProvider userId={session?.user?.id} status={status}>
      {children}
    </WebSocketProvider>
  )
}

export function Providers({ children }: { children: React.ReactNode }) {
  const router = useRouter()

  React.useEffect(() => {
    applyLockZoom(getLockZoomEnabled())
  }, [])

  return (
    <ThemeProvider attribute="class" defaultTheme="dark" themes={["dark", "light", "amoled"]} enableSystem={false} disableTransitionOnChange>
      <RouterProvider navigate={router.push}>
        <SessionProvider refetchOnWindowFocus={false} refetchInterval={0} refetchWhenOffline={false}>
          <LastAppTracker />
          <UserProvider>
            <EncryptionProvider>
              <SessionWebSocketProvider>
                <AlertBusProvider>
                  <NotificationProvider>
                    <GlobalMediaPlayerProvider>
                      <IrisSidebarProvider>{children}</IrisSidebarProvider>
                    </GlobalMediaPlayerProvider>
                    <AlertBus />
                    {process.env.NODE_ENV === "development" && <IrisDevToolsBridge />}
                  </NotificationProvider>
                </AlertBusProvider>
              </SessionWebSocketProvider>
            </EncryptionProvider>
          </UserProvider>
        </SessionProvider>
      </RouterProvider>
    </ThemeProvider>
  )
}
