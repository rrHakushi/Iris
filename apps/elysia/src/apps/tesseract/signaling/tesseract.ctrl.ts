import { HTTP_STATUS } from "../../../constants"
import { Elysia } from "elysia"
import { TESSERACT } from "../constants"
import { session } from "../../../core/plugins/session"
import { Unauthorized } from "../../../core/errors/http-errors"
import { TesseractModel } from "./tesseract.model"
import { tesseractServ } from "./tesseract.serv"

export const tesseractController = new Elysia({ prefix: "/tesseract" })
  .use(session())

  // --- 1. GET /tesseract/identity ---
  .get(
    "/identity",
    {
      detail: {
        summary:
          "Get Tesseract LAN lobby scope and optional authenticated user profile",
        tags: ["Tesseract"],
      },
      response: {
        [HTTP_STATUS.OK]: TesseractModel.identityResponse,
      },
    },
    async ({ request, server }) => {
      const remoteAddr =
        (
          server as {
            requestIP?: (req: Request) => { address?: string } | null
          } | null
        )?.requestIP?.(request)?.address ?? null
      return await tesseractServ.getIdentity(request, remoteAddr)
    }
  )

  // --- 1b. GET /tesseract/rtc-config ---
  .get(
    "/rtc-config",
    {
      detail: {
        summary: "Get WebRTC ICE/STUN/TURN configuration for Tesseract",
      },
    },
    () => {
      const iceServers: Array<{
        urls: string | string[]
        username?: string
        credential?: string
      }> = [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" },
        { urls: "stun:stun.cloudflare.com:3478" },
      ]
      const turnUrls = Bun.env.TESSERACT_TURN_URLS?.split(",")
        .map((u) => u.trim())
        .filter(Boolean)
      if (turnUrls && turnUrls.length > 0) {
        iceServers.push({
          urls: turnUrls,
          username: Bun.env.TESSERACT_TURN_USERNAME || undefined,
          credential: Bun.env.TESSERACT_TURN_CREDENTIAL || undefined,
        })
      }
      return { iceServers, iceCandidatePoolSize: 4 }
    }
  )

  // --- 2. GET /tesseract/events (SSE fallback when WS upgrade is unavailable) ---
  .get(
    "/events",
    {
      query: TesseractModel.eventsQuery,
      detail: {
        summary: "Server-Sent Events signaling fallback stream for Tesseract",
        tags: ["Tesseract"],
      },
    },
    async ({ query, request, server }) => {
      const remoteAddr =
        (
          server as {
            requestIP?: (req: Request) => { address?: string } | null
          } | null
        )?.requestIP?.(request)?.address ?? null
      const encoder = new TextEncoder()
      let peerId: string | null = null
      let closed = false
      let keepAliveTimer: ReturnType<typeof setInterval> | null = null

      const stream = new ReadableStream<Uint8Array>({
        async start(controller) {
          const cleanup = async () => {
            if (closed) return
            closed = true
            if (keepAliveTimer) {
              clearInterval(keepAliveTimer)
              keepAliveTimer = null
            }
            if (peerId) {
              const id = peerId
              peerId = null
              await tesseractServ.disconnectPeer(id)
            }
            try {
              controller.close()
            } catch {
              /* ignored */
            }
          }

          request.signal.addEventListener("abort", () => {
            void cleanup()
          })

          const result = await tesseractServ.connectPeer({
            transport: {
              send: (serialized: string) => {
                if (closed) return
                try {
                  controller.enqueue(encoder.encode(`data: ${serialized}\n\n`))
                } catch {
                  /* ignored */
                }
              },
              close: () => {
                void cleanup()
              },
            },
            request,
            remoteAddress: remoteAddr,
            deviceId: query.deviceId,
            tabId: query.tabId,
            alias: query.alias,
            deviceType: query.deviceType,
            os: query.os,
            browser: query.browser,
            requireShelfApproval: query.approval === "true",
            issueSseSecret: true,
            isAborted: () => closed || request.signal.aborted,
          })

          if (!result) return
          peerId = result.peerId

          keepAliveTimer = setInterval(() => {
            if (closed) return
            try {
              controller.enqueue(encoder.encode(": keepalive\n\n"))
            } catch {
              void cleanup()
            }
          }, TESSERACT.SSE_KEEPALIVE_MS)
        },
        async cancel() {
          if (closed) return
          closed = true
          if (keepAliveTimer) {
            clearInterval(keepAliveTimer)
            keepAliveTimer = null
          }
          if (peerId) {
            const id = peerId
            peerId = null
            await tesseractServ.disconnectPeer(id)
          }
        },
      })

      return new Response(stream, {
        headers: {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache, no-transform",
          Connection: "keep-alive",
        },
      })
    }
  )

  // --- 5. POST /tesseract/signal (HTTP signaling companion for SSE fallback) ---
  .post(
    "/signal",
    {
      body: TesseractModel.signalBody,
      detail: {
        summary:
          "Send a Tesseract signaling frame when using SSE fallback transport",
        tags: ["Tesseract"],
      },
      response: {
        [HTTP_STATUS.OK]: TesseractModel.signalResponse,
        [HTTP_STATUS.UNAUTHORIZED]: TesseractModel.unauthorizedError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: TesseractModel.validationError,
      },
    },
    async ({ body }) => {
      const allowed = await tesseractServ.verifySseSignalAccess(
        body.peerId,
        body.sseSecret
      )
      if (!allowed) {
        throw new Unauthorized("Invalid Tesseract peer credentials")
      }
      await tesseractServ.handleClientSignal(body.peerId, body.payload)
      return { ok: true }
    }
  )

export default tesseractController
