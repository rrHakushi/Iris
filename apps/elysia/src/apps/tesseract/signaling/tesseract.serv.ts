import type { BusEnvelope, TesseractStore } from "./tesseract.store"
import { MemoryTesseractStore } from "./memory-tesseract.store"
import { RedisTesseractStore } from "./redis-tesseract.store"
import { randomBytes, timingSafeEqual } from "node:crypto"
import { prisma } from "@NamelessLiberty/db"
import { getProfileCustomization } from "@NamelessLiberty/shared"
import type {
  TesseractClientSignal,
  TesseractDeviceType,
  TesseractPeer,
  TesseractPeerUser,
  TesseractRoomInfo,
  TesseractServerEvent,
} from "@NamelessLiberty/shared"
import { LogFactory } from "@NamelessLiberty/logger"
import { TESSERACT, WS_CLOSE_CODE } from "../constants"
import { resolveSessionFromRequest } from "../../../core/plugins/session"
import {
  extractTrustedClientIp,
  isPrivateOrLoopbackIp,
  normalizeIpAddress,
} from "../../../core/utils/network"

export { isPrivateOrLoopbackIp, normalizeIpAddress }

const logger = new LogFactory("Elysia:Tesseract")

export interface TesseractPeerTransport {
  send(serialized: string): void
  close?(code?: number, reason?: string): void
}

export function isPrivateLanOrigin(originUrl: string): boolean {
  try {
    const parsed = new URL(originUrl)
    const host = parsed.hostname.toLowerCase()
    if (host === "localhost" || host.endsWith(".local")) {
      return true
    }
    return isPrivateOrLoopbackIp(host)
  } catch {
    return false
  }
}

/**
 * Extracts client IP from forwarded headers only when the immediate peer is a trusted proxy.
 */
export function extractClientIp(
  request: Request,
  remoteAddress?: string | null
): string {
  // Step 1: Delegate to shared trusted-proxy IP extractor (prevents LAN lobby spoofing)
  const resolved = extractTrustedClientIp(request, remoteAddress)
  return resolved === "unknown" ? "" : resolved
}

function getIpv6Prefix64(ip: string): string {
  // Expand :: shorthand enough to extract first 4 hextets for /64 subnet grouping
  const halves = ip.split("::")
  if (halves.length === 1) {
    return ip
      .split(":")
      .slice(0, TESSERACT.IPV6_PREFIX_HEXTETS)
      .map((h) => h.padStart(TESSERACT.IPV6_HEXTET_PAD, "0"))
      .join(":")
  }
  const left = (halves[0] || "").split(":").filter(Boolean)
  const right = (halves[1] || "").split(":").filter(Boolean)
  const missing = Math.max(
    0,
    TESSERACT.IPV6_HEXTET_COUNT - left.length - right.length
  )
  const full = [...left, ...Array(missing).fill("0"), ...right]
  return full
    .slice(0, TESSERACT.IPV6_PREFIX_HEXTETS)
    .map((h) => h.padStart(TESSERACT.IPV6_HEXTET_PAD, "0"))
    .join(":")
}

export function resolveLanLobbyId(rawIp: string): {
  roomId: string
  lanScope: "lan" | "nat"
} {
  const ip = normalizeIpAddress(rawIp)
  if (!ip) {
    return {
      roomId: `lan:isolated:${crypto.randomUUID()}`,
      lanScope: "nat",
    }
  }

  if (isPrivateOrLoopbackIp(ip)) {
    return {
      roomId: "lan:local",
      lanScope: "lan",
    }
  }

  if (ip.includes(":")) {
    return {
      roomId: `lan:nat:${getIpv6Prefix64(ip)}`,
      lanScope: "nat",
    }
  }

  return {
    roomId: `lan:nat:${ip}`,
    lanScope: "nat",
  }
}

function sanitizeAlias(raw?: string | null, fallback = "LAN Device"): string {
  const cleaned = (raw || "").replace(/[\r\n\t]+/g, " ").trim()
  if (!cleaned) return fallback
  return cleaned.slice(0, TESSERACT.MAX_ALIAS_LENGTH)
}

function sanitizeClientId(raw?: string | null): string | undefined {
  const cleaned = (raw || "")
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .slice(0, TESSERACT.MAX_ID_LENGTH)
  return cleaned || undefined
}

function normalizeDeviceType(raw?: string | null): TesseractDeviceType {
  if (raw === "mobile" || raw === "tablet" || raw === "desktop") return raw
  return "desktop"
}

interface LocalPeerSession {
  peer: TesseractPeer
  roomId: string
  transport: TesseractPeerTransport
}

export class TesseractServ {
  private static instance: TesseractServ

  private store: TesseractStore | null = null
  private localPeers = new Map<string, LocalPeerSession>()
  private socketKeyToPeerId = new WeakMap<object, string>()
  private closedTransportKeys = new WeakSet<object>()
  private tabIdToPeerId = new Map<string, string>()
  private peerIdToTabId = new Map<string, string>()
  private cleanupTimer: ReturnType<typeof setInterval> | null = null

  public static getInstance(): TesseractServ {
    if (!TesseractServ.instance) {
      TesseractServ.instance = new TesseractServ()
    }
    return TesseractServ.instance
  }

  private getStore(): TesseractStore {
    if (this.store) return this.store

    const onBus = (envelope: BusEnvelope) => this.handleBusEnvelope(envelope)
    const isTest =
      Bun.env.BUN_ENV === "test" ||
      Bun.env.NODE_ENV === "test" ||
      process.env.NODE_ENV === "test"
    const redisHost = Bun.env.REDIS_HOST
    const redisPort = Bun.env.REDIS_PORT

    if (!isTest && redisHost && redisPort) {
      this.store = new RedisTesseractStore(
        {
          host: redisHost,
          port: Number(redisPort),
          password: Bun.env.REDIS_PASSWORD || undefined,
          db: Bun.env.REDIS_DB ? Number(Bun.env.REDIS_DB) : 0,
        },
        onBus
      )
    } else {
      this.store = new MemoryTesseractStore(onBus)
    }

    if (!this.cleanupTimer && !isTest) {
      this.cleanupTimer = setInterval(() => {
        void this.pruneActiveRooms()
      }, TESSERACT.CLEANUP_INTERVAL_MS)
    }

    return this.store
  }

  public async shutdown(): Promise<void> {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer)
      this.cleanupTimer = null
    }
    if (this.store instanceof RedisTesseractStore) {
      await this.store.disconnect()
    }
    this.store = null
  }

  public resetForTests(): void {
    for (const [peerId, session] of this.localPeers.entries()) {
      try {
        session.transport.close?.(WS_CLOSE_CODE.NORMAL, "Reset")
      } catch {
        /* ignored */
      }
      this.localPeers.delete(peerId)
    }
    this.tabIdToPeerId.clear()
    this.peerIdToTabId.clear()
    if (this.store instanceof MemoryTesseractStore) {
      this.store.reset()
    } else {
      this.store = null
    }
  }

  private handleBusEnvelope(envelope: BusEnvelope): void {
    // Keep local peer metadata in sync when another cluster worker updates or disconnects a peer
    if (envelope.event.event === "peer:updated") {
      const updatedPeer = envelope.event.data.peer
      const localSession = this.localPeers.get(updatedPeer.peerId)
      if (localSession) {
        localSession.peer = updatedPeer
      }
    } else if (envelope.event.event === "peer:left") {
      const leftPeerId = envelope.event.data.peerId
      const localSession = this.localPeers.get(leftPeerId)
      if (localSession) {
        this.localPeers.delete(leftPeerId)
        try {
          localSession.transport.close?.(WS_CLOSE_CODE.NORMAL, "Left")
        } catch {
          /* ignored */
        }
      }
    }

    const serialized = JSON.stringify(envelope.event)

    if (envelope.targetPeerId) {
      const session = this.localPeers.get(envelope.targetPeerId)
      if (session) {
        try {
          session.transport.send(serialized)
        } catch (err) {
          logger.warn(`Failed sending to peer ${envelope.targetPeerId}: ${err}`)
        }
      }
      return
    }

    if (envelope.targetRoomId) {
      for (const session of this.localPeers.values()) {
        if (session.roomId !== envelope.targetRoomId) continue
        if (
          envelope.excludePeerId &&
          session.peer.peerId === envelope.excludePeerId
        ) {
          continue
        }
        try {
          session.transport.send(serialized)
        } catch (err) {
          logger.warn(
            `Failed broadcasting to peer ${session.peer.peerId}: ${err}`
          )
        }
      }
    }
  }

  private async pruneActiveRooms(): Promise<void> {
    const store = this.getStore()
    const roomIds = new Set<string>()
    for (const session of this.localPeers.values()) {
      roomIds.add(session.roomId)
    }

    for (const roomId of roomIds) {
      try {
        const { prunedPeerIds } = await store.listAlivePeers(roomId)
        for (const prunedId of prunedPeerIds) {
          await store.publishBus({
            targetRoomId: roomId,
            event: {
              event: "peer:left",
              data: { peerId: prunedId },
              timestamp: Date.now(),
            },
          })
        }
      } catch {
        /* ignored */
      }
    }
  }

  private async resolveAuthenticatedPeerUser(
    request: Request
  ): Promise<TesseractPeerUser | null> {
    try {
      const { user } = await resolveSessionFromRequest(request)
      if (!user) return null

      let displayName = user.username
      let avatarUrl: string | null = null

      try {
        const dbUser = await prisma.orm.public.User.select(
          "id",
          "username",
          "customization"
        ).first({ id: user.id })
        if (dbUser) {
          const profile = getProfileCustomization(dbUser.customization)
          displayName = profile.displayName || dbUser.username
          avatarUrl = profile.avatarUrl ?? null
        }
      } catch {
        // Fallback cleanly to session user if profile query is unavailable (e.g., unit tests)
      }

      return {
        id: user.id,
        username: user.username,
        displayName,
        avatarUrl,
      }
    } catch {
      return null
    }
  }

  public async getIdentity(request: Request, remoteAddress?: string | null) {
    const clientIp = extractClientIp(request, remoteAddress)
    const { roomId, lanScope } = resolveLanLobbyId(clientIp)
    const user = await this.resolveAuthenticatedPeerUser(request)

    return {
      isAuthenticated: user !== null,
      user,
      lanRoomId: roomId,
      lanScope,
    }
  }

  private async buildJoinedEvent(
    store: TesseractStore,
    roomInfo: TesseractRoomInfo,
    peer: TesseractPeer
  ): Promise<TesseractServerEvent> {
    const { alive, prunedPeerIds } = await store.listAlivePeers(roomInfo.roomId)
    for (const prunedId of prunedPeerIds) {
      await store.publishBus({
        targetRoomId: roomInfo.roomId,
        event: {
          event: "peer:left",
          data: { peerId: prunedId },
          timestamp: Date.now(),
        },
      })
    }
    return {
      event: "room:joined",
      data: {
        selfPeerId: peer.peerId,
        selfPeer: peer,
        room: roomInfo,
        peers: alive.filter((p) => p.peerId !== peer.peerId),
      },
      timestamp: Date.now(),
    }
  }

  public async connectPeer(params: {
    transport: TesseractPeerTransport
    transportKey?: object
    request: Request
    remoteAddress?: string | null
    deviceId?: string | null
    tabId?: string | null
    alias?: string | null
    deviceType?: string | null
    os?: string | null
    browser?: string | null
    requireShelfApproval?: boolean
    issueSseSecret?: boolean
    isAborted?: () => boolean
  }): Promise<{ peerId: string; sseSecret?: string } | null> {
    const isCancelled = () =>
      Boolean(
        params.isAborted?.() ||
        (params.transportKey &&
          this.closedTransportKeys.has(params.transportKey))
      )

    if (isCancelled()) return null

    const store = this.getStore()
    const verifiedUser = await this.resolveAuthenticatedPeerUser(params.request)
    if (isCancelled()) return null

    const clientIp = extractClientIp(params.request, params.remoteAddress)
    const { roomId, lanScope } = resolveLanLobbyId(clientIp)
    const roomInfo: TesseractRoomInfo = {
      roomId,
      lanScope,
    }

    const tabId = sanitizeClientId(params.tabId)
    if (tabId) {
      const previousPeerId = this.tabIdToPeerId.get(tabId)
      if (previousPeerId) {
        await this.disconnectPeer(previousPeerId)
      }
    }
    if (isCancelled()) return null

    const peerId = crypto.randomUUID()
    const deviceId = sanitizeClientId(params.deviceId)
    const defaultAlias = verifiedUser?.displayName
      ? `${verifiedUser.displayName}'s ${params.os || "Device"}`
      : `${params.os || "Local"} ${params.browser || "Browser"}`

    const peer: TesseractPeer = {
      peerId,
      deviceId,
      alias: sanitizeAlias(params.alias, defaultAlias),
      deviceType: normalizeDeviceType(params.deviceType),
      os: (params.os || "Unknown OS").slice(0, TESSERACT.MAX_OS_BROWSER_LENGTH),
      browser: (params.browser || "Browser").slice(
        0,
        TESSERACT.MAX_OS_BROWSER_LENGTH
      ),
      isAuthenticated: verifiedUser !== null,
      user: verifiedUser,
      // Only authenticated users may enable shelf download approval gating
      requireShelfApproval: Boolean(
        verifiedUser && params.requireShelfApproval
      ),
      joinedAt: Date.now(),
    }

    await store.putPeer(roomInfo.roomId, peer)

    let sseSecret: string | undefined
    if (params.issueSseSecret) {
      sseSecret = randomBytes(TESSERACT.SSE_SECRET_BYTES).toString("hex")
      await store.setSseSecret(peerId, sseSecret)
    }

    if (isCancelled()) {
      await store.removePeer(roomInfo.roomId, peerId)
      return null
    }

    this.localPeers.set(peerId, {
      peer,
      roomId: roomInfo.roomId,
      transport: params.transport,
    })

    if (params.transportKey) {
      this.socketKeyToPeerId.set(params.transportKey, peerId)
    }
    if (tabId) {
      this.tabIdToPeerId.set(tabId, peerId)
      this.peerIdToTabId.set(peerId, tabId)
    }

    const joinedEvent = await this.buildJoinedEvent(store, roomInfo, peer)

    params.transport.send(
      JSON.stringify(sseSecret ? { ...joinedEvent, sseSecret } : joinedEvent)
    )

    await store.publishBus({
      targetRoomId: roomInfo.roomId,
      excludePeerId: peerId,
      event: {
        event: "peer:joined",
        data: { peer },
        timestamp: Date.now(),
      },
    })

    return { peerId, sseSecret }
  }

  public getPeerIdByTransportKey(key: object): string | undefined {
    return this.socketKeyToPeerId.get(key)
  }

  public async verifySseSignalAccess(
    peerId: string,
    secret: string
  ): Promise<boolean> {
    if (!peerId || !secret) return false
    const store = this.getStore()
    const expected = await store.getSseSecret(peerId)
    if (!expected) return false
    const a = Buffer.from(secret)
    const b = Buffer.from(expected)
    if (a.length !== b.length) return false
    return timingSafeEqual(a, b)
  }

  private async resolveSignalContext(peerId: string, rawMessage: unknown) {
    const store = this.getStore()
    const session = this.localPeers.get(peerId)
    let peer: TesseractPeer | null = session?.peer ?? null
    let roomId: string | null = session?.roomId ?? null

    if (!session) {
      roomId = await store.getPeerRoomId(peerId)
      if (!roomId) return
      peer = await store.getPeer(roomId, peerId)
      if (!peer) return
    }

    if (!peer || !roomId) return

    let parsed: unknown = rawMessage
    if (typeof rawMessage === "string") {
      try {
        parsed = JSON.parse(rawMessage)
      } catch {
        return
      }
    }

    if (!parsed || typeof parsed !== "object") return
    const msg = parsed as TesseractClientSignal

    return { store, session, peer, roomId, msg }
  }

  public async handleClientSignal(
    peerId: string,
    rawMessage: unknown
  ): Promise<void> {
    const resolved = await this.resolveSignalContext(peerId, rawMessage)
    if (!resolved) return
    const { store, session, peer, roomId, msg } = resolved

    const sendToSelf = async (event: TesseractServerEvent) => {
      if (session) {
        session.transport.send(JSON.stringify(event))
      } else {
        await store.publishBus({ targetPeerId: peerId, event })
      }
    }

    switch (msg.type) {
      case "ping": {
        await store.refreshPeerAlive(peerId, roomId)
        await sendToSelf({
          event: "pong",
          data: { timestamp: Date.now() },
          timestamp: Date.now(),
        })
        return
      }

      case "leave": {
        await this.disconnectPeer(peerId)
        return
      }

      case "peer:update": {
        const updated: TesseractPeer = {
          ...peer,
          alias:
            msg.alias !== undefined
              ? sanitizeAlias(msg.alias, peer.alias)
              : peer.alias,
          requireShelfApproval:
            msg.requireShelfApproval !== undefined
              ? Boolean(peer.isAuthenticated && msg.requireShelfApproval)
              : peer.requireShelfApproval,
        }
        if (session) {
          session.peer = updated
        }
        await store.putPeer(roomId, updated)
        await store.publishBus({
          targetRoomId: roomId,
          event: {
            event: "peer:updated",
            data: { peer: updated },
            timestamp: Date.now(),
          },
        })
        return
      }

      case "rtc:offer":
      case "rtc:answer":
      case "rtc:ice": {
        await this.handleRtcSignal(store, roomId, peerId, msg)
        return
      }
      case "relay:ctrl":
      case "relay:xfer": {
        await this.handleRelaySignal(store, roomId, peerId, msg)
        return
      }
      case "direct:offer": {
        await this.handleDirectOffer(
          store,
          roomId,
          peerId,
          peer,
          msg,
          sendToSelf
        )
        return
      }
      case "direct:response": {
        await this.handleDirectResponse(store, roomId, peerId, msg)
        return
      }
      default:
        return
    }
  }

  private async handleRtcSignal(
    store: TesseractStore,
    roomId: string,
    peerId: string,
    msg: Extract<
      TesseractClientSignal,
      { type: "rtc:offer" | "rtc:answer" | "rtc:ice" }
    >
  ): Promise<void> {
    if (!msg.toPeerId || typeof msg.toPeerId !== "string") return
    const target = await store.getPeer(roomId, msg.toPeerId)
    if (!target) return

    const event: TesseractServerEvent =
      msg.type === "rtc:offer"
        ? {
            event: "rtc:offer",
            data: { fromPeerId: peerId, sdp: msg.sdp },
            timestamp: Date.now(),
          }
        : msg.type === "rtc:answer"
          ? {
              event: "rtc:answer",
              data: { fromPeerId: peerId, sdp: msg.sdp },
              timestamp: Date.now(),
            }
          : {
              event: "rtc:ice",
              data: { fromPeerId: peerId, candidate: msg.candidate },
              timestamp: Date.now(),
            }

    await store.publishBus({
      targetPeerId: msg.toPeerId,
      event,
    })
  }

  private async handleRelaySignal(
    store: TesseractStore,
    roomId: string,
    peerId: string,
    msg: Extract<TesseractClientSignal, { type: "relay:ctrl" | "relay:xfer" }>
  ): Promise<void> {
    if (!msg.toPeerId || typeof msg.toPeerId !== "string") return
    const target = await store.getPeer(roomId, msg.toPeerId)
    if (!target) return

    const event: TesseractServerEvent =
      msg.type === "relay:ctrl"
        ? {
            event: "relay:ctrl",
            data: {
              fromPeerId: peerId,
              payload: String(msg.payload ?? ""),
            },
            timestamp: Date.now(),
          }
        : {
            event: "relay:xfer",
            data: {
              fromPeerId: peerId,
              transferId: String(msg.transferId ?? ""),
              frameType: msg.frameType === "chunk" ? "chunk" : "header",
              data: String(msg.data ?? ""),
            },
            timestamp: Date.now(),
          }

    await store.publishBus({
      targetPeerId: msg.toPeerId,
      event,
    })
  }

  private async handleDirectOffer(
    store: TesseractStore,
    roomId: string,
    peerId: string,
    peer: TesseractPeer,
    msg: Extract<TesseractClientSignal, { type: "direct:offer" }>,
    sendToSelf: (event: TesseractServerEvent) => Promise<void>
  ): Promise<void> {
    // Server-side enforcement: Direct Send is strictly for logged-in IRIS users
    if (!peer.isAuthenticated || !peer.user) {
      await sendToSelf({
        event: "room:error",
        data: {
          code: "UNAUTHORIZED",
          message: "Sign in to an IRIS account to use Direct Send.",
        },
        timestamp: Date.now(),
      })
      return
    }

    if (!msg.toPeerId || !msg.offerId || !Array.isArray(msg.items)) return
    const target = await store.getPeer(roomId, msg.toPeerId)
    if (!target) return

    await store.publishBus({
      targetPeerId: msg.toPeerId,
      event: {
        event: "direct:offer",
        data: {
          offerId: String(msg.offerId).slice(0, TESSERACT.MAX_ID_LENGTH),
          fromPeerId: peerId,
          fromAlias: peer.alias,
          // Always stamped server-side so receivers can trust same-account auto-accept
          fromUserId: peer.user.id,
          fromUser: peer.user,
          toPeerId: msg.toPeerId,
          items: msg.items.slice(0, TESSERACT.MAX_DIRECT_OFFER_ITEMS),
          totalBytes: Number(msg.totalBytes) || 0,
          createdAt: Date.now(),
        },
        timestamp: Date.now(),
      },
    })
  }

  private async handleDirectResponse(
    store: TesseractStore,
    roomId: string,
    peerId: string,
    msg: Extract<TesseractClientSignal, { type: "direct:response" }>
  ): Promise<void> {
    if (!msg.toPeerId || !msg.offerId) return
    const target = await store.getPeer(roomId, msg.toPeerId)
    if (!target) return

    await store.publishBus({
      targetPeerId: msg.toPeerId,
      event: {
        event: "direct:response",
        data: {
          offerId: String(msg.offerId).slice(0, TESSERACT.MAX_ID_LENGTH),
          fromPeerId: peerId,
          toPeerId: msg.toPeerId,
          accepted: Boolean(msg.accepted),
          autoAccepted: Boolean(msg.autoAccepted),
          reason: msg.reason
            ? String(msg.reason).slice(0, TESSERACT.MAX_REASON_LENGTH)
            : undefined,
        },
        timestamp: Date.now(),
      },
    })
  }

  public async disconnectPeer(
    peerIdOrTransportKey: string | object
  ): Promise<void> {
    let peerId: string | undefined
    if (typeof peerIdOrTransportKey === "string") {
      peerId = peerIdOrTransportKey
    } else {
      this.closedTransportKeys.add(peerIdOrTransportKey)
      peerId = this.socketKeyToPeerId.get(peerIdOrTransportKey)
      this.socketKeyToPeerId.delete(peerIdOrTransportKey)
    }

    if (!peerId) return
    const tabId = this.peerIdToTabId.get(peerId)
    if (tabId) {
      this.peerIdToTabId.delete(peerId)
      if (this.tabIdToPeerId.get(tabId) === peerId) {
        this.tabIdToPeerId.delete(tabId)
      }
    }

    const store = this.getStore()
    const session = this.localPeers.get(peerId)
    let roomId = session?.roomId ?? null
    if (!roomId) {
      roomId = await store.getPeerRoomId(peerId)
    }
    if (!roomId) return

    this.localPeers.delete(peerId)
    await store.removePeer(roomId, peerId)
    await store.publishBus({
      targetRoomId: roomId,
      excludePeerId: peerId,
      event: {
        event: "peer:left",
        data: { peerId },
        timestamp: Date.now(),
      },
    })
  }
}

export const tesseractServ = TesseractServ.getInstance()
