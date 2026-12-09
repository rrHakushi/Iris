const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", "::1"])

export function normalizeB64(id: unknown): string {
  if (!id || typeof id !== "string") return ""
  return id.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

export function bufferToBase64Url(buf: ArrayBuffer | Uint8Array | ArrayBufferView | string | null | undefined): string {
  if (!buf) return ""
  let bytes: Uint8Array
  if (buf instanceof Uint8Array) {
    bytes = buf
  } else if (ArrayBuffer.isView(buf)) {
    bytes = new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength)
  } else if (buf instanceof ArrayBuffer) {
    bytes = new Uint8Array(buf)
  } else if (typeof buf === "string") {
    return buf
  } else {
    try {
      bytes = new Uint8Array(buf as ArrayBufferLike)
    } catch {
      return ""
    }
  }
  let binary = ""
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!)
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

export function base64UrlToBuffer(str: string): ArrayBuffer {
  if (!str) return new ArrayBuffer(0)
  const base64 = str.replace(/-/g, "+").replace(/_/g, "/") + "==".slice(0, (4 - (str.length % 4)) % 4)
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes.buffer
}

export function encodeCborAttestation(authData: Uint8Array): ArrayBuffer {
  const parts: number[] = []
  parts.push(0xa3)
  parts.push(0x63, 0x66, 0x6d, 0x74)
  parts.push(0x64, 0x6e, 0x6f, 0x6e, 0x65)
  parts.push(0x67, 0x61, 0x74, 0x74, 0x53, 0x74, 0x6d, 0x74)
  parts.push(0xa0)
  parts.push(0x68, 0x61, 0x75, 0x74, 0x68, 0x44, 0x61, 0x74, 0x61)
  if (authData.length < 256) {
    parts.push(0x58, authData.length)
  } else {
    parts.push(0x59, (authData.length >> 8) & 0xff, authData.length & 0xff)
  }
  for (let i = 0; i < authData.length; i++) {
    parts.push(authData[i]!)
  }
  return new Uint8Array(parts).buffer
}

export function rawToDerSignature(rawSig: Uint8Array): Uint8Array {
  const r = rawSig.slice(0, 32)
  const s = rawSig.slice(32, 64)

  const trimLeadingZeros = (arr: Uint8Array) => {
    let i = 0
    while (i < arr.length - 1 && arr[i] === 0) i++
    return arr.slice(i)
  }

  let rTrim = trimLeadingZeros(r)
  let sTrim = trimLeadingZeros(s)

  if ((rTrim[0] ?? 0) & 0x80) {
    const padded = new Uint8Array(rTrim.length + 1)
    padded.set(rTrim, 1)
    rTrim = padded
  }
  if ((sTrim[0] ?? 0) & 0x80) {
    const padded = new Uint8Array(sTrim.length + 1)
    padded.set(sTrim, 1)
    sTrim = padded
  }

  const totalLen = 2 + rTrim.length + 2 + sTrim.length
  const der = new Uint8Array(2 + totalLen)
  let offset = 0

  der[offset++] = 0x30
  der[offset++] = totalLen
  der[offset++] = 0x02
  der[offset++] = rTrim.length
  der.set(rTrim, offset)
  offset += rTrim.length
  der[offset++] = 0x02
  der[offset++] = sTrim.length
  der.set(sTrim, offset)

  return der
}

export function validateWebAuthnCaller(
  senderUrl: string,
  requestedRpId?: string
): { ok: true; validatedRpId: string; callerHost: string; callerOrigin: string } | { ok: false; error: string } {
  if (!senderUrl || typeof senderUrl !== "string") {
    return { ok: false, error: "Untrusted sender context" }
  }
  let parsed: URL
  try {
    parsed = new URL(senderUrl)
  } catch {
    return { ok: false, error: "Invalid sender URL" }
  }

  const host = parsed.hostname.toLowerCase()
  const isHttps = parsed.protocol === "https:"
  const isLocalHttp = parsed.protocol === "http:" && LOOPBACK_HOSTS.has(host)
  if (!isHttps && !isLocalHttp) {
    return { ok: false, error: "WebAuthn requires HTTPS or localhost origin" }
  }

  const rpId = String(requestedRpId || host)
    .toLowerCase()
    .trim()
    .replace(/\.+$/, "")
  if (!rpId) {
    return { ok: false, error: "Invalid Relying Party ID" }
  }

  const isIp = /^(\d{1,3}\.){3}\d{1,3}$/.test(host) || host.includes(":")
  if (!LOOPBACK_HOSTS.has(rpId)) {
    if (isIp && rpId !== host) {
      return { ok: false, error: `Caller ${host} is not authorized for RP ID ${rpId}` }
    }
    if (!isIp && !rpId.includes(".")) {
      return { ok: false, error: "Invalid RP ID: bare domain label is not permitted" }
    }
  }

  const isDomainValid = host === rpId || (!isIp && !LOOPBACK_HOSTS.has(rpId) && host.endsWith("." + rpId))
  if (!isDomainValid) {
    return { ok: false, error: `Cannot use passkey: Caller domain ${host} is not authorized for RP ID ${rpId}` }
  }

  return { ok: true, validatedRpId: rpId, callerHost: host, callerOrigin: parsed.origin }
}

export function isPasskeyRpIdAuthorized(effectiveRpId: string, validatedRpId: string): boolean {
  if (!effectiveRpId || !validatedRpId) return false
  return effectiveRpId.toLowerCase().trim() === validatedRpId.toLowerCase().trim()
}
