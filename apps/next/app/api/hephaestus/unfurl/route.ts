import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

const FETCH_TIMEOUT_MS = 5000
const HTTP_BAD_REQUEST = 400
const HTTP_UNPROCESSABLE = 422

function isPrivateHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase()
  if (
    lower === "localhost" ||
    lower === "::1" ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal")
  ) {
    return true
  }
  const privateIpv4 =
    /^(127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(1[6-9]|2\d|3[01])\.)/
  return privateIpv4.test(lower)
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) =>
      String.fromCodePoint(Number.parseInt(hex, 16))
    )
    .replace(/&#(\d+);/g, (_, dec: string) =>
      String.fromCodePoint(Number.parseInt(dec, 10))
    )
    .trim()
}

function extractMeta(html: string, keys: string[]): string | undefined {
  for (const key of keys) {
    const attrPattern = new RegExp(
      `<meta[^>]+(?:property|name)=["']${key}["'][^>]+content=["']([^"']+)["'][^>]*>`,
      "i"
    )
    const reversedPattern = new RegExp(
      `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${key}["'][^>]*>`,
      "i"
    )
    const match = html.match(attrPattern) ?? html.match(reversedPattern)
    if (match?.[1] !== undefined) {
      return decodeHtmlEntities(match[1])
    }
  }
  return undefined
}

function extractTitle(html: string): string | undefined {
  const ogTitle = extractMeta(html, ["og:title", "twitter:title"])
  if (ogTitle !== undefined) {
    return ogTitle
  }
  const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i)
  return titleMatch?.[1] !== undefined
    ? decodeHtmlEntities(titleMatch[1])
    : undefined
}

function extractFavicon(html: string, baseUrl: URL): string {
  const iconMatch =
    html.match(
      /<link[^>]+rel=["'](?:shortcut )?icon["'][^>]+href=["']([^"']+)["'][^>]*>/i
    ) ??
    html.match(
      /<link[^>]+href=["']([^"']+)["'][^>]+rel=["'](?:shortcut )?icon["'][^>]*>/i
    )

  if (iconMatch?.[1] !== undefined) {
    try {
      return new URL(iconMatch[1], baseUrl).toString()
    } catch {
      return `${baseUrl.origin}/favicon.ico`
    }
  }
  return `${baseUrl.origin}/favicon.ico`
}

function resolveMaybeUrl(raw: string | undefined, baseUrl: URL): string | undefined {
  if (raw === undefined) {
    return undefined
  }
  try {
    return new URL(raw, baseUrl).toString()
  } catch {
    return raw
  }
}

/**
 * Resolves OpenGraph preview metadata (`title`, `description`, `image`, `siteName`, `favicon`)
 * for a public `https://` URL.
 */
export async function GET(request: NextRequest) {
  const rawUrl = request.nextUrl.searchParams.get("url")
  if (rawUrl === null || rawUrl.trim() === "") {
    return NextResponse.json(
      { error: "Missing url query parameter" },
      { status: HTTP_BAD_REQUEST }
    )
  }

  let parsed: URL
  try {
    parsed = new URL(rawUrl)
  } catch {
    return NextResponse.json(
      { error: "Invalid URL" },
      { status: HTTP_BAD_REQUEST }
    )
  }

  if (parsed.protocol !== "https:" || isPrivateHostname(parsed.hostname)) {
    return NextResponse.json(
      { error: "Only public HTTPS URLs are supported" },
      { status: HTTP_BAD_REQUEST }
    )
  }

  try {
    const response = await fetch(parsed.toString(), {
      headers: {
        "User-Agent": "HephaestusRichLinkBot/1.0",
        Accept: "text/html,application/xhtml+xml",
      },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    })

    if (!response.ok) {
      return NextResponse.json(
        {
          title: parsed.hostname.replace(/^www\./, ""),
          siteName: parsed.hostname.replace(/^www\./, ""),
          favicon: `${parsed.origin}/favicon.ico`,
        },
        { status: 200 }
      )
    }

    const html = await response.text()
    const title = extractTitle(html) ?? parsed.hostname.replace(/^www\./, "")
    const description = extractMeta(html, [
      "og:description",
      "twitter:description",
      "description",
    ])
    const image = resolveMaybeUrl(
      extractMeta(html, ["og:image", "twitter:image"]),
      parsed
    )
    const siteName =
      extractMeta(html, ["og:site_name"]) ??
      parsed.hostname.replace(/^www\./, "")
    const favicon = extractFavicon(html, parsed)

    return NextResponse.json({
      title,
      description,
      image,
      siteName,
      favicon,
    })
  } catch {
    return NextResponse.json(
      { error: "Unable to fetch metadata for target URL" },
      { status: HTTP_UNPROCESSABLE }
    )
  }
}
