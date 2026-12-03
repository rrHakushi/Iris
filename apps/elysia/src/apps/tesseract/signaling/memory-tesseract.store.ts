import { EventEmitter } from "node:events"
import type { TesseractPeer } from "@NamelessLiberty/shared"
import { TIME } from "../constants"
import type { BusEnvelope, TesseractStore } from "./tesseract.store"

const PEER_TTL_SECONDS = 45

export class MemoryTesseractStore implements TesseractStore {
  private roomPeers = new Map<string, Map<string, TesseractPeer>>()
  private alivePeers = new Map<string, { roomId: string; expiresAt: number }>()
  private sseSecrets = new Map<string, string>()
  private emitter = new EventEmitter()

  constructor(onBus: (envelope: BusEnvelope) => void) {
    this.emitter.on("bus", onBus)
  }

  reset() {
    this.roomPeers.clear()
    this.alivePeers.clear()
    this.sseSecrets.clear()
  }

  async putPeer(roomId: string, peer: TesseractPeer): Promise<void> {
    let map = this.roomPeers.get(roomId)
    if (!map) {
      map = new Map()
      this.roomPeers.set(roomId, map)
    }
    map.set(peer.peerId, peer)
    await this.refreshPeerAlive(peer.peerId, roomId)
  }

  async getPeer(roomId: string, peerId: string): Promise<TesseractPeer | null> {
    return this.roomPeers.get(roomId)?.get(peerId) ?? null
  }

  async getPeerRoomId(peerId: string): Promise<string | null> {
    const entry = this.alivePeers.get(peerId)
    if (!entry || entry.expiresAt <= Date.now()) return null
    return entry.roomId
  }

  async removePeer(roomId: string, peerId: string): Promise<void> {
    const map = this.roomPeers.get(roomId)
    if (map) {
      map.delete(peerId)
      if (map.size === 0) {
        this.roomPeers.delete(roomId)
      }
    }
    this.alivePeers.delete(peerId)
    this.sseSecrets.delete(peerId)
  }

  async refreshPeerAlive(peerId: string, roomId: string): Promise<void> {
    this.alivePeers.set(peerId, {
      roomId,
      expiresAt: Date.now() + PEER_TTL_SECONDS * TIME.MS_PER_SECOND,
    })
  }

  async listAlivePeers(
    roomId: string
  ): Promise<{ alive: TesseractPeer[]; prunedPeerIds: string[] }> {
    const map = this.roomPeers.get(roomId)
    if (!map || map.size === 0) return { alive: [], prunedPeerIds: [] }

    const now = Date.now()
    const alive: TesseractPeer[] = []
    const prunedPeerIds: string[] = []

    for (const [peerId, peer] of map.entries()) {
      const entry = this.alivePeers.get(peerId)
      if (!entry || entry.expiresAt <= now) {
        prunedPeerIds.push(peerId)
        map.delete(peerId)
        this.alivePeers.delete(peerId)
      } else {
        alive.push(peer)
      }
    }

    return { alive, prunedPeerIds }
  }

  async setSseSecret(peerId: string, secret: string): Promise<void> {
    this.sseSecrets.set(peerId, secret)
  }

  async getSseSecret(peerId: string): Promise<string | null> {
    return this.sseSecrets.get(peerId) ?? null
  }

  async deleteSseSecret(peerId: string): Promise<void> {
    this.sseSecrets.delete(peerId)
  }

  async publishBus(envelope: BusEnvelope): Promise<void> {
    this.emitter.emit("bus", envelope)
  }
}
