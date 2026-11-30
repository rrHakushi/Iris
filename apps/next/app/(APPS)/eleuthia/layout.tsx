import type { Metadata } from "next"
import React from "react"

export const metadata: Metadata = {
  title: {
    default: "Eleuthia | Identity",
    template: "%s | Eleuthia",
  },
  description: "Identity management",
  openGraph: {
    title: "Eleuthia | Identity",
    description: "Identity management",
    siteName: "IRIS",
    images: [
      {
        url: "/banners/eleuthia.png",
        width: 1200,
        height: 630,
        alt: "Eleuthia - Identity management",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Eleuthia | Identity",
    description: "Identity management",
    images: ["/banners/eleuthia.png"],
  },
}

export default function EleuthiaLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return <>{children}</>
}

