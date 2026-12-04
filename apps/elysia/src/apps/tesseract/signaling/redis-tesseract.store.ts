import { RedisClient } from "bun"
import type { TesseractPeer } from "@NamelessLiberty/shared"
import { CACHE_TTL } from "../constants"
import {
  getPeerAliveKey,
  getRoomPeersKey,
  getSseSecretKey,
} from "./tesseract.store"
import type { BusEnvelope, TesseractStore } from "./tesseract.store"

const PEER_TTL_SECONDS = CACHE_TTL.PEER_ALIVE_SECONDS
const PEER_HASH_TTL_SECONDS = CACHE_TTL.ONE_DAY_SECONDS
const REDIS_BUS_CHANNEL = "tesseract:bus"

function buildRedisUrl(redisConfig: {
  host: string
  port: number
  password?: string
  db: number
}): string {
  const auth = redisConfig.password
    ? `:${encodeURIComponent(redisConfig.password)}@`
    : ""
  return `redis://${auth}${redisConfig.host}:${redisConfig.port}/${redisConfig.db}`
}

export class RedisTesseractStore implements TesseractStore {
  private pub: RedisClient
  private sub: RedisClient
  private subReady: Promise<void>

  constructor(
    redisConfig: {
      host: string
      port: number
      password?: string
      db: number
    },
    onBus: (envelope: BusEnvelope) => void
  ) {
    const url = buildRedisUrl(redisConfig)
    const options = { maxRetries: 3 }

    this.pub = new RedisClient(url, options)
    this.sub = new RedisClient(url, options)

    this.pub.onclose = (err) => {
      if (err) {
        console.warn(`Tesseract Redis pub error: ${err.message}`)
      }
    }
    this.sub.onclose = (err) => {
      if (err) {
        console.warn(`Tesseract Redis sub error: ${err.message}`)
      }
    }

    this.subReady = this.sub
      .subscribe(REDIS_BUS_CHANNEL, (message, channel) => {
        if (channel !== REDIS_BUS_CHANNEL) return
        try {
          const envelope = JSON.parse(message) as BusEnvelope
          onBus(envelope)
        } catch {
          /* ignored */
        }
      })
      .then(() => undefined)
  }

  async putPeer(roomId: string, peer: TesseractPeer): Promise<void> {
    const peersKey = getRoomPeersKey(roomId)
    await Promise.all([
      this.pub.hset(peersKey, peer.peerId, JSON.stringify(peer)),
      this.pub.expire(peersKey, PEER_HASH_TTL_SECONDS),
      this.pub.set(getPeerAliveKey(peer.peerId), roomId, "EX", PEER_TTL_SECONDS),
    ])
  }

  async getPeer(roomId: string, peerId: string): Promise<TesseractPeer | null> {
    const raw = await this.pub.hget(getRoomPeersKey(roomId), peerId)
    if (!raw) return null
    try {
      return JSON.parse(raw) as TesseractPeer
    } catch {
      return null
    }
  }

  async getPeerRoomId(peerId: string): Promise<string | null> {
    return await this.pub.get(getPeerAliveKey(peerId))
  }

  async removePeer(roomId: string, peerId: string): Promise<void> {
    await Promise.all([
      this.pub.hdel(getRoomPeersKey(roomId), peerId),
      this.pub.del(getPeerAliveKey(peerId)),
      this.pub.del(getSseSecretKey(peerId)),
    ])
  }

  async refreshPeerAlive(peerId: string, roomId: string): Promise<void> {
    await Promise.all([
      this.pub.set(getPeerAliveKey(peerId), roomId, "EX", PEER_TTL_SECONDS),
      this.pub.expire(getRoomPeersKey(roomId), PEER_HASH_TTL_SECONDS),
    ])
  }

  async listAlivePeers(
    roomId: string
  ): Promise<{ alive: TesseractPeer[]; prunedPeerIds: string[] }> {
    const peersKey = getRoomPeersKey(roomId)
    const rawEntries = await this.pub.hgetall(peersKey)
    const peerIds = Object.keys(rawEntries)
    if (peerIds.length === 0) return { alive: [], prunedPeerIds: [] }

    const existsRes = await Promise.all(
      peerIds.map((id) => this.pub.exists(getPeerAliveKey(id)))
    )

    const alive: TesseractPeer[] = []
    const prunedPeerIds: string[] = []

    for (let i = 0; i < peerIds.length; i++) {
      const peerId = peerIds[i]!
      const isAlive = Boolean(existsRes[i])
      if (!isAlive) {
        prunedPeerIds.push(peerId)
        continue
      }
      try {
        alive.push(JSON.parse(rawEntries[peerId]!) as TesseractPeer)
      } catch {
        prunedPeerIds.push(peerId)
      }
    }

    if (prunedPeerIds.length > 0) {
      const [first, ...rest] = prunedPeerIds
      await this.pub.hdel(peersKey, first!, ...rest)
    }

    return { alive, prunedPeerIds }
  }

  async setSseSecret(peerId: string, secret: string): Promise<void> {
    await this.pub.set(
      getSseSecretKey(peerId),
      secret,
      "EX",
      PEER_HASH_TTL_SECONDS
    )
  }

  async getSseSecret(peerId: string): Promise<string | null> {
    return await this.pub.get(getSseSecretKey(peerId))
  }

  async deleteSseSecret(peerId: string): Promise<void> {
    await this.pub.del(getSseSecretKey(peerId))
  }

  async publishBus(envelope: BusEnvelope): Promise<void> {
    await this.subReady
    await this.pub.publish(REDIS_BUS_CHANNEL, JSON.stringify(envelope))
  }

  async disconnect(): Promise<void> {
    try {
      await this.sub.unsubscribe(REDIS_BUS_CHANNEL)
    } catch {
      /* ignored */
    }
    try {
      this.pub.close()
      this.sub.close()
    } catch {
      /* ignored */
    }
  }
}
