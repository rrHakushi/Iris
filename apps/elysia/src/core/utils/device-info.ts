export type ClientType = "web" | "tauri" | "extension" | "api" | "unknown"

export interface RequestDeviceMetadata {
  ipAddress: string | null
  userAgent: string | null
  deviceName: string
  clientType: ClientType
}

const VALID_CLIENT_TYPES = new Set<ClientType>(["web", "tauri", "extension", "api", "unknown"])
const MAX_IP_LENGTH = 64
const MAX_USER_AGENT_LENGTH = 512
const MAX_DEVICE_NAME_LENGTH = 120

/**
 * Extracts the best-effort client IP address from reverse proxy headers.
 */
export function extractClientIp(request: Request): string | null {
  const cfIp = request.headers.get("cf-connecting-ip")?.trim()
  if (cfIp) return cfIp.slice(0, MAX_IP_LENGTH)

  const xff = request.headers.get("x-forwarded-for")
  if (xff) {
    const first = xff.split(",")[0]?.trim()
    if (first) return first.slice(0, MAX_IP_LENGTH)
  }

  const realIp = request.headers.get("x-real-ip")?.trim()
  if (realIp) return realIp.slice(0, MAX_IP_LENGTH)

  return null
}

function detectBrowser(ua: string): string {
  if (ua.includes("Firefox/") && !ua.includes("Seamonkey/")) return "Firefox"
  if (ua.includes("Edg/") || ua.includes("Edge/")) return "Edge"
  if (ua.includes("OPR/") || ua.includes("Opera/")) return "Opera"
  if (ua.includes("Vivaldi/")) return "Vivaldi"
  if (ua.includes("Brave/")) return "Brave"
  if (ua.includes("Chrome/") && !ua.includes("Chromium/")) return "Chrome"
  if (ua.includes("Safari/") && !ua.includes("Chrome/") && !ua.includes("Chromium/")) return "Safari"
  if (ua.includes("curl/")) return "curl"
  if (ua.includes("Bun/")) return "Bun"
  if (ua.includes("Tauri")) return "IRIS Desktop"
  return "Browser"
}

function detectOs(ua: string): string {
  if (ua.includes("AppleTV")) return "Apple TV"
  if (ua.includes("Tizen")) return "Samsung TV"
  if (ua.includes("Web0S") || ua.includes("webOS")) return "LG TV"
  if (ua.includes("Roku")) return "Roku"
  if (ua.includes("Android TV") || ua.includes("BRAVIA") || ua.includes("SHIELD")) return "Android TV"
  if (ua.includes("Windows NT")) return "Windows"
  if (ua.includes("Android")) return "Android"
  if (ua.includes("iPad")) return "iPadOS"
  if (ua.includes("iPhone") || ua.includes("iPod")) return "iOS"
  if (ua.includes("CrOS")) return "ChromeOS"
  if (ua.includes("Mac OS X") || ua.includes("Macintosh")) return "macOS"
  if (ua.includes("Linux")) return "Linux"
  return "Unknown OS"
}

/**
 * Extracts IP, User-Agent, client type, and a human-friendly device name from an incoming Request.
 */
export function extractDeviceMetadata(request: Request, overrideDeviceName?: string | null): RequestDeviceMetadata {
  const ipAddress = extractClientIp(request)
  const rawUa = request.headers.get("user-agent")?.trim() ?? null
  const userAgent = rawUa ? rawUa.slice(0, MAX_USER_AGENT_LENGTH) : null

  const headerClientType = request.headers.get("x-client-type")?.trim().toLowerCase() as ClientType | undefined
  let clientType: ClientType = headerClientType && VALID_CLIENT_TYPES.has(headerClientType) ? headerClientType : "web"

  if (!headerClientType && userAgent) {
    if (userAgent.includes("Tauri")) clientType = "tauri"
    else if (userAgent.includes("curl/") || userAgent.includes("Bun/")) clientType = "api"
  }

  const headerDeviceName = request.headers.get("x-device-name")?.trim()
  const rawOverride = overrideDeviceName?.trim()
  const usableOverride = rawOverride && rawOverride !== "Device" && rawOverride !== "Unknown Device" ? rawOverride : null

  let deviceName: string
  if (usableOverride) {
    deviceName = usableOverride.slice(0, MAX_DEVICE_NAME_LENGTH)
  } else if (headerDeviceName) {
    deviceName = headerDeviceName.slice(0, MAX_DEVICE_NAME_LENGTH)
  } else if (clientType === "extension") {
    deviceName = "Akaromi Firefox Extension"
  } else if (clientType === "tauri") {
    const os = userAgent ? detectOs(userAgent) : "Desktop"
    deviceName = `IRIS Desktop (${os})`
  } else if (userAgent) {
    const browser = detectBrowser(userAgent)
    const os = detectOs(userAgent)
    deviceName = os === "Unknown OS" ? browser : `${browser} on ${os}`
  } else {
    deviceName = "Unknown Device"
  }

  return {
    ipAddress,
    userAgent,
    deviceName,
    clientType,
  }
}
