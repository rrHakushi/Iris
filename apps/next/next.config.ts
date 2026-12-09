import type { NextConfig } from "next"
import createNextIntlPlugin from "next-intl/plugin"

const withNextIntl = createNextIntlPlugin("./i18n/request.ts")

const rawApiUrl = (typeof Bun !== "undefined" ? Bun.env.ELYSIA_URL : process.env.ELYSIA_URL) || "http://localhost:4000"
const apiUrl = rawApiUrl.replace(/\$\{ELYSIA_PORT\}|\$ELYSIA_PORT/g, "4000")

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  allowedDevOrigins: ["100.83.32.74"],
  typescript: {
    ignoreBuildErrors: true,
  },
  experimental: {
    optimizePackageImports: [
      "recharts",
      "@workspace/ui",
      "@NamelessLiberty/shared",
      "@NamelessLiberty/borealis",
      "@NamelessLiberty/akaromi",
      "@NamelessLiberty/kiroshi",
      "@NamelessLiberty/eleuthia",
      "@NamelessLiberty/hephaestus",
      "@NamelessLiberty/reliquary",
      "@NamelessLiberty/tesseract",
    ],
  },
  transpilePackages: ["@workspace/ui", "@NamelessLiberty/akaromi", "@NamelessLiberty/borealis", "@NamelessLiberty/eleuthia", "@NamelessLiberty/hephaestus", "@NamelessLiberty/iris", "@NamelessLiberty/kiroshi", "@NamelessLiberty/reliquary", "@NamelessLiberty/tesseract"],
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 180, // 6 months (180 days)
    maximumDiskCacheSize: 30 * 1024 * 1024 * 1024, // 30 GB in bytes
    remotePatterns: [
      { protocol: "https", hostname: "**.anilist.co" },
      { protocol: "https", hostname: "cdn.myanimelist.net" },
      { protocol: "https", hostname: "**.simkl.in" },
      { protocol: "https", hostname: "**.thetvdb.com" },
      { protocol: "https", hostname: "images.igdb.com" },
      { protocol: "https", hostname: "books.google.com" },
      { protocol: "http", hostname: "books.google.com" },
      { protocol: "https", hostname: "**.google.com" },
      { protocol: "http", hostname: "**.google.com" },
      { protocol: "https", hostname: "**.googleusercontent.com" },
      { protocol: "http", hostname: "**.googleusercontent.com" },
      { protocol: "https", hostname: "**.deezer.com" },
      { protocol: "https", hostname: "**.dzcdn.net" },
      { protocol: "https", hostname: "cdn-images.dzcdn.net" },
      { protocol: "https", hostname: "image.tmdb.org" },
      { protocol: "https", hostname: "lastfm.freetls.fastly.net" },
      { protocol: "https", hostname: "**" },
      { protocol: "http", hostname: "**" },
    ],
  },
  async rewrites() {
    return [
      {
        source: "/.well-known/openid-configuration",
        destination: `${apiUrl}/.well-known/openid-configuration`,
      },
      {
        source: "/.well-known/oauth-authorization-server",
        destination: `${apiUrl}/.well-known/oauth-authorization-server`,
      },
      {
        source: "/.well-known/jwks.json",
        destination: `${apiUrl}/.well-known/jwks.json`,
      },
      {
        source: "/public/:path*",
        destination: `${apiUrl}/public/:path*`,
      },
      {
        source: "/elysia",
        destination: `${apiUrl}`,
      },
      {
        source: "/elysia/:path*",
        destination: `${apiUrl}/:path*`,
      },
    ]
  },
}

export default withNextIntl(nextConfig)
