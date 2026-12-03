import Redis from "ioredis"
import type { TesseractPeer } from "@NamelessLiberty/shared"
import { LogFactory } from "@NamelessLiberty/logger"
import { CACHE_TTL } from "../constants"
import {
  getPeerAliveKey,
  getRoomPeersKey,
  getSseSecretKey,
} from "./tesseract.store"
import type { BusEnvelope, TesseractStore } from "./tesseract.store"

const logger = new LogFactory("Elysia:Tesseract")
const PEER_TTL_SECONDS = CACHE_TTL.PEER_ALIVE_SECONDS
const PEER_HASH_TTL_SECONDS = CACHE_TTL.ONE_DAY_SECONDS
const REDIS_BUS_CHANNEL = "tesseract:bus"

export class RedisTesseractStore implements TesseractStore {
  private pub: Redis
  private sub: Redis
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
    const common = {
      host: redisConfig.host,
      port: redisConfig.port,
      password: redisConfig.password,
      db: redisConfig.db,
      maxRetriesPerRequest: 3,
      enableReadyCheck: true,
    }

    this.pub = new Redis(common)
    this.sub = new Redis(common)

    this.pub.on("error", (err) => {
      logger.warn(`Tesseract Redis pub error: ${err.message}`)
    })
    this.sub.on("error", (err) => {
      logger.warn(`Tesseract Redis sub error: ${err.message}`)
    })

    this.sub.on("message", (channel, message) => {
      if (channel !== REDIS_BUS_CHANNEL) return
      try {
        const envelope = JSON.parse(message) as BusEnvelope
        onBus(envelope)
      } catch {
        /* ignored */
      }
    })

    this.subReady = this.sub.subscribe(REDIS_BUS_CHANNEL).then(() => undefined)
  }

  async putPeer(roomId: string, peer: TesseractPeer): Promise<void> {
    const peersKey = getRoomPeersKey(roomId)
    await this.pub
      .multi()
      .hset(peersKey, peer.peerId, JSON.stringify(peer))
      .expire(peersKey, PEER_HASH_TTL_SECONDS)
      .set(getPeerAliveKey(peer.peerId), roomId, "EX", PEER_TTL_SECONDS)
      .exec()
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
    await this.pub
      .multi()
      .hdel(getRoomPeersKey(roomId), peerId)
      .del(getPeerAliveKey(peerId))
      .del(getSseSecretKey(peerId))
      .exec()
  }

  async refreshPeerAlive(peerId: string, roomId: string): Promise<void> {
    await this.pub
      .multi()
      .set(getPeerAliveKey(peerId), roomId, "EX", PEER_TTL_SECONDS)
      .expire(getRoomPeersKey(roomId), PEER_HASH_TTL_SECONDS)
      .exec()
  }

  async listAlivePeers(
    roomId: string
  ): Promise<{ alive: TesseractPeer[]; prunedPeerIds: string[] }> {
    const peersKey = getRoomPeersKey(roomId)
    const rawEntries = await this.pub.hgetall(peersKey)
    const peerIds = Object.keys(rawEntries)
    if (peerIds.length === 0) return { alive: [], prunedPeerIds: [] }

    const pipeline = this.pub.pipeline()
    for (const id of peerIds) {
      pipeline.exists(getPeerAliveKey(id))
    }
    const existsRes = await pipeline.exec()

    const alive: TesseractPeer[] = []
    const prunedPeerIds: string[] = []

    for (let i = 0; i < peerIds.length; i++) {
      const peerId = peerIds[i]!
      const existsTuple = existsRes?.[i]
      const isAlive = existsTuple && existsTuple[1] === 1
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
      await this.pub.hdel(peersKey, ...prunedPeerIds)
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
      this.pub.disconnect()
      this.sub.disconnect()
    } catch {
      /* ignored */
    }
  }
}
