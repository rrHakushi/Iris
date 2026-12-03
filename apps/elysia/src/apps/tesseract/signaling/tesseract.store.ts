import type {
  TesseractPeer,
  TesseractServerEvent,
} from "@NamelessLiberty/shared"

export interface BusEnvelope {
  targetRoomId?: string
  targetPeerId?: string
  excludePeerId?: string
  event: TesseractServerEvent
}

export interface TesseractStore {
  putPeer(roomId: string, peer: TesseractPeer): Promise<void>
  getPeer(roomId: string, peerId: string): Promise<TesseractPeer | null>
  getPeerRoomId(peerId: string): Promise<string | null>
  removePeer(roomId: string, peerId: string): Promise<void>
  refreshPeerAlive(peerId: string, roomId: string): Promise<void>
  listAlivePeers(
    roomId: string
  ): Promise<{ alive: TesseractPeer[]; prunedPeerIds: string[] }>
  setSseSecret(peerId: string, secret: string): Promise<void>
  getSseSecret(peerId: string): Promise<string | null>
  deleteSseSecret(peerId: string): Promise<void>
  publishBus(envelope: BusEnvelope): Promise<void>
}

export function getRoomPeersKey(roomId: string): string {
  return `tesseract:room:${roomId}:peers`
}

export function getPeerAliveKey(peerId: string): string {
  return `tesseract:peer:${peerId}:alive`
}

export function getSseSecretKey(peerId: string): string {
  return `tesseract:peer:${peerId}:sse`
}
