import { Elysia, t } from "elysia"
import { prisma } from "@NamelessLiberty/db"
import { session } from "../../../core/plugins/session"
import { wsHub } from "../../../core/ws/ws.serv"
import { Forbidden, NotFound } from "../../../core/errors/http-errors"
import { getBucketObject } from "../../../core/utils/s3"
import { BorealisLibraryModel } from "./library.model"
import { BorealisLibraryServ, canManageLibraries } from "./library.serv"
import { serveDirectPlay, serveLosslessRemux, serveSubtitleTrack } from "./library.streamer"
import type { ProbedAudioTrack, ProbedSubtitleTrack } from "./library.prober"

const adminRoutes = new Elysia()
  .use(session())
  .get(
    "/admin/libraries",
    {
      detail: { summary: "List all configured media libraries (Admin)", tags: ["Borealis Library - Admin"] },
    },
    async ({ session: s }) => {
      const user = s.requireUser()
      if (!canManageLibraries(user.permissions)) throw new Forbidden("Missing MANAGE_MEDIA_LIBRARIES permission")
      return await BorealisLibraryServ.listAdminLibraries()
    }
  )
  .post(
    "/admin/libraries",
    {
      body: BorealisLibraryModel.createLibraryBody,
      detail: { summary: "Create a media library (Admin)", tags: ["Borealis Library - Admin"] },
    },
    async ({ body, session: s }) => {
      const user = s.requireUser()
      if (!canManageLibraries(user.permissions)) throw new Forbidden("Missing MANAGE_MEDIA_LIBRARIES permission")
      return await BorealisLibraryServ.createLibrary(body)
    }
  )
  .patch(
    "/admin/libraries/:libraryId",
    {
      params: BorealisLibraryModel.libraryIdParam,
      body: BorealisLibraryModel.updateLibraryBody,
      detail: { summary: "Update a media library (Admin)", tags: ["Borealis Library - Admin"] },
    },
    async ({ params: { libraryId }, body, session: s }) => {
      const user = s.requireUser()
      if (!canManageLibraries(user.permissions)) throw new Forbidden("Missing MANAGE_MEDIA_LIBRARIES permission")
      return await BorealisLibraryServ.updateLibrary(libraryId, body)
    }
  )
  .delete(
    "/admin/libraries/:libraryId",
    {
      params: BorealisLibraryModel.libraryIdParam,
      detail: { summary: "Delete a media library (Admin)", tags: ["Borealis Library - Admin"] },
    },
    async ({ params: { libraryId }, session: s }) => {
      const user = s.requireUser()
      if (!canManageLibraries(user.permissions)) throw new Forbidden("Missing MANAGE_MEDIA_LIBRARIES permission")
      return await BorealisLibraryServ.deleteLibrary(libraryId)
    }
  )
  .post(
    "/admin/libraries/:libraryId/scan",
    {
      params: BorealisLibraryModel.libraryIdParam,
      detail: { summary: "Trigger a library scan (Admin)", tags: ["Borealis Library - Admin"] },
    },
    async ({ params: { libraryId }, session: s }) => {
      const user = s.requireUser()
      if (!canManageLibraries(user.permissions)) throw new Forbidden("Missing MANAGE_MEDIA_LIBRARIES permission")
      return await BorealisLibraryServ.triggerScan(libraryId)
    }
  )
  .get(
    "/admin/browse-fs",
    {
      query: BorealisLibraryModel.browseFsQuery,
      detail: { summary: "Browse allowed server media directories (Admin)", tags: ["Borealis Library - Admin"] },
    },
    async ({ query, session: s }) => {
      const user = s.requireUser()
      if (!canManageLibraries(user.permissions)) throw new Forbidden("Missing MANAGE_MEDIA_LIBRARIES permission")
      return await BorealisLibraryServ.browseFilesystem(query.path)
    }
  )

const userRoutes = new Elysia()
  .use(session())
  .get(
    "/",
    {
      detail: { summary: "List accessible media libraries", tags: ["Borealis Library"] },
    },
    async ({ session: s }) => {
      const user = s.requireUser()
      return await BorealisLibraryServ.listAccessibleLibraries(user.id, user.permissions)
    }
  )
  .get(
    "/continue-watching",
    {
      detail: { summary: "Get Continue Watching items across accessible libraries", tags: ["Borealis Library"] },
    },
    async ({ session: s }) => {
      const user = s.requireUser()
      return await BorealisLibraryServ.getContinueWatching(user.id, user.permissions)
    }
  )
  .get(
    "/preferences",
    {
      detail: { summary: "Get user playback & auto-tracking preferences", tags: ["Borealis Library"] },
    },
    async ({ session: s }) => {
      const user = s.requireUser()
      return await BorealisLibraryServ.getPreferences(user.id)
    }
  )
  .patch(
    "/preferences",
    {
      body: BorealisLibraryModel.preferencesBody,
      detail: { summary: "Update user playback & auto-tracking preferences", tags: ["Borealis Library"] },
    },
    async ({ body, session: s }) => {
      const user = s.requireUser()
      return await BorealisLibraryServ.updatePreferences(user.id, body)
    }
  )
  .get(
    "/by-media/:mediaType/:mediaId",
    {
      params: BorealisLibraryModel.byMediaParams,
      detail: { summary: "Find playable library items for a Borealis media ID", tags: ["Borealis Library"] },
    },
    async ({ params: { mediaType, mediaId }, session: s }) => {
      const user = s.requireUser()
      return await BorealisLibraryServ.findPlayableForMedia(mediaType, mediaId, user.id, user.permissions)
    }
  )
  .get(
    "/:libraryId/items",
    {
      params: BorealisLibraryModel.libraryIdParam,
      query: BorealisLibraryModel.itemsQuery,
      detail: { summary: "List items in a media library", tags: ["Borealis Library"] },
    },
    async ({ params: { libraryId }, query, session: s }) => {
      const user = s.requireUser()
      return await BorealisLibraryServ.getLibraryItems(libraryId, user.id, user.permissions, query)
    }
  )
  .get(
    "/:libraryId/items/:itemId",
    {
      params: BorealisLibraryModel.itemParams,
      detail: { summary: "Get library item details and files", tags: ["Borealis Library"] },
    },
    async ({ params: { libraryId, itemId }, session: s }) => {
      const user = s.requireUser()
      return await BorealisLibraryServ.getLibraryItemDetail(libraryId, itemId, user.id, user.permissions)
    }
  )
  .post(
    "/:libraryId/items/:itemId/match",
    {
      params: BorealisLibraryModel.itemParams,
      body: BorealisLibraryModel.fixMatchBody,
      detail: { summary: "Manually link/fix match for a library item", tags: ["Borealis Library"] },
    },
    async ({ params: { libraryId, itemId }, body, session: s }) => {
      const user = s.requireUser()
      if (!canManageLibraries(user.permissions)) throw new Forbidden("Missing MANAGE_MEDIA_LIBRARIES permission")
      return await BorealisLibraryServ.fixItemMatch(libraryId, itemId, body)
    }
  )
  .patch(
    "/:libraryId/items/:itemId/folder",
    {
      params: BorealisLibraryModel.itemParams,
      body: t.Object({
        folder: t.Nullable(t.String()),
      }),
      detail: { summary: "Move a library item into or out of a folder in RustFS", tags: ["Borealis Library"] },
    },
    async ({ params: { libraryId, itemId }, body, session: s }) => {
      const user = s.requireUser()
      return await BorealisLibraryServ.moveItemToFolder(libraryId, itemId, body.folder, user.id, user.permissions)
    }
  )
  .delete(
    "/:libraryId/items/:itemId",
    {
      params: BorealisLibraryModel.itemParams,
      detail: { summary: "Delete a library item and its files from RustFS", tags: ["Borealis Library"] },
    },
    async ({ params: { libraryId, itemId }, session: s }) => {
      const user = s.requireUser()
      return await BorealisLibraryServ.deleteLibraryItem(libraryId, itemId, user.id, user.permissions)
    }
  )
  .post(
    "/:libraryId/upload/presign",
    {
      params: BorealisLibraryModel.libraryIdParam,
      body: t.Object({
        fileName: t.String({ minLength: 1 }),
        folder: t.Optional(t.String()),
        contentType: t.Optional(t.String()),
      }),
      detail: { summary: "Get presigned RustFS PUT URL or direct upload endpoint", tags: ["Borealis Library"] },
    },
    async ({ params: { libraryId }, body, session: s }) => {
      const user = s.requireUser()
      return await BorealisLibraryServ.getUploadPresign(
        libraryId,
        user.id,
        user.permissions,
        body.fileName,
        body.folder,
        body.contentType
      )
    }
  )
  .post(
    "/:libraryId/upload/complete",
    {
      params: BorealisLibraryModel.libraryIdParam,
      detail: { summary: "Trigger library scan after direct presigned upload", tags: ["Borealis Library"] },
    },
    async ({ params: { libraryId }, session: s }) => {
      const user = s.requireUser()
      return await BorealisLibraryServ.completeUploadScan(libraryId, user.id, user.permissions)
    }
  )
  .put(
    "/:libraryId/upload-raw",
    {
      params: BorealisLibraryModel.libraryIdParam,
      query: t.Object({
        fileName: t.String({ minLength: 1 }),
        folder: t.Optional(t.String()),
      }),
      parse: "none",
      detail: { summary: "Stream raw file body directly into RustFS", tags: ["Borealis Library"] },
    },
    async ({ params: { libraryId }, query, request, session: s }) => {
      const user = s.requireUser()
      if (!request.body) {
        return new Response("Missing request body", { status: 400 })
      }
      const lenHeader = request.headers.get("content-length")
      const contentLength = lenHeader ? Number(lenHeader) : undefined
      return await BorealisLibraryServ.uploadRawStreamToLibrary(
        libraryId,
        user.id,
        user.permissions,
        query.fileName,
        query.folder,
        request.headers.get("content-type") ?? undefined,
        Number.isFinite(contentLength) ? contentLength : undefined,
        request.body
      )
    }
  )
  .post(
    "/:libraryId/upload",
    {
      params: BorealisLibraryModel.libraryIdParam,
      parse: "none",
      detail: { summary: "Upload a media or book file to the library's RustFS bucket", tags: ["Borealis Library"] },
    },
    async ({ params: { libraryId }, request, session: s }) => {
      const user = s.requireUser()
      const form = await request.formData()
      const file = form.get("file")
      const folder = form.get("folder")
      if (!(file instanceof File)) {
        return new Response("Missing file field", { status: 400 })
      }
      return await BorealisLibraryServ.uploadFileToLibrary(
        libraryId,
        user.id,
        user.permissions,
        file,
        typeof folder === "string" ? folder : undefined
      )
    }
  )

const playbackRoutes = new Elysia()
  .use(session())
  .get(
    "/files/:fileId",
    {
      params: BorealisLibraryModel.fileIdParam,
      detail: { summary: "Get playback manifest for a media file", tags: ["Borealis Library - Playback"] },
    },
    async ({ params: { fileId }, session: s }) => {
      const user = s.requireUser()
      return await BorealisLibraryServ.getPlaybackManifest(fileId, user.id, user.permissions)
    }
  )
  .get(
    "/stream/:fileId",
    {
      params: BorealisLibraryModel.fileIdParam,
      query: BorealisLibraryModel.streamQuery,
      detail: { summary: "Stream media file (Direct Play Range or Lossless Remux)", tags: ["Borealis Library - Playback"] },
    },
    async ({ params: { fileId }, query, request, session: s }) => {
      const user = s.requireUser()
      const { file, bucketName } = await BorealisLibraryServ.getAuthorizedFile(fileId, user.id, user.permissions)

      if (query.mode === "remux") {
        const audioTracks = (file.audioTracks as ProbedAudioTrack[] | null) ?? []
        const trackIdx = query.audioTrack ?? 0
        const chosenAudio = audioTracks[trackIdx] ?? audioTracks[0]
        return serveLosslessRemux(
          bucketName,
          file.filePath,
          {
            startSec: query.start,
            audioStreamIndex: chosenAudio?.streamIndex,
            audioFallback: query.audioFallback ?? "copy",
          },
          request.signal
        )
      }

      return await serveDirectPlay(bucketName, file.filePath, request)
    }
  )
  .get(
    "/covers/:fileId",
    {
      params: BorealisLibraryModel.fileIdParam,
      detail: { summary: "Serve extracted cover image for a library file", tags: ["Borealis Library - Playback"] },
    },
    async ({ params: { fileId }, session: s }) => {
      const user = s.requireUser()
      const { file, bucketName } = await BorealisLibraryServ.getAuthorizedFile(fileId, user.id, user.permissions)
      const ch = file.chapters as { epubMeta?: { coverKey?: string; coverMimeType?: string } } | null
      const coverKey = ch?.epubMeta?.coverKey
      if (!coverKey) throw new NotFound("Cover image not found")
      const obj = await getBucketObject({ bucket: bucketName, key: coverKey })
      if (!obj?.body) throw new NotFound("Cover image not found in RustFS")
      return new Response(obj.body as BodyInit, {
        status: 200,
        headers: {
          "Content-Type": ch?.epubMeta?.coverMimeType || obj.contentType || "image/jpeg",
          "Cache-Control": "private, max-age=86400",
        },
      })
    }
  )
  .get(
    "/subtitles/:fileId/:trackIndex",
    {
      params: BorealisLibraryModel.subtitleParams,
      detail: { summary: "Serve WebVTT or raw ASS/SSA subtitle track", tags: ["Borealis Library - Playback"] },
    },
    async ({ params: { fileId, trackIndex }, session: s }) => {
      const user = s.requireUser()
      const { file, bucketName } = await BorealisLibraryServ.getAuthorizedFile(fileId, user.id, user.permissions)
      const tracks = (file.subtitleTracks as ProbedSubtitleTrack[] | null) ?? []
      const idx = Number(trackIndex)
      const track = tracks.find((t) => t.index === idx) ?? tracks[idx]
      if (!track) throw new NotFound("Subtitle track not found")
      return await serveSubtitleTrack(bucketName, file.filePath, track)
    }
  )
  .post(
    "/progress/:fileId",
    {
      params: BorealisLibraryModel.fileIdParam,
      body: BorealisLibraryModel.progressBody,
      detail: { summary: "Save playback resume timestamp and trigger Borealis auto-tracking", tags: ["Borealis Library - Playback"] },
    },
    async ({ params: { fileId }, body, session: s }) => {
      const user = s.requireUser()
      await BorealisLibraryServ.getAuthorizedFile(fileId, user.id, user.permissions)
      return await BorealisLibraryServ.saveProgress(user.id, fileId, body)
    }
  )
  .get(
    "/cast/devices",
    {
      detail: { summary: "List user's devices available for casting (excludes extensions)", tags: ["Borealis Library - Cast"] },
    },
    async ({ session: s }) => {
      const user = s.requireUser()
      const sessions = await prisma.orm.public.Session.where({ userId: user.id })
        .orderBy((row) => row.lastActiveAt.desc())
        .select("id", "deviceName", "clientType", "lastActiveAt")
        .all()
      const filtered = sessions.filter(
        (sess) =>
          sess.clientType.toLowerCase() !== "extension" &&
          !sess.deviceName.toLowerCase().includes("extension")
      )
      return {
        wsConnected: wsHub.hasUserConnections(user.id),
        currentSessionId: s.sessionId,
        devices: filtered.map((sess) => ({
          id: sess.id,
          deviceName: sess.deviceName,
          clientType: sess.clientType,
          lastActiveAt: sess.lastActiveAt,
          isCurrent: sess.id === s.sessionId,
        })),
      }
    }
  )
  .post(
    "/cast",
    {
      body: BorealisLibraryModel.castBody,
      detail: { summary: "Cast playback to another connected device", tags: ["Borealis Library - Cast"] },
    },
    async ({ body, session: s }) => {
      const user = s.requireUser()
      await BorealisLibraryServ.getAuthorizedFile(body.fileId, user.id, user.permissions)
      const delivered = wsHub.sendToUser(user.id, "borealis:cast:play", {
        fileId: body.fileId,
        positionSec: body.positionSec ?? 0,
        targetSessionId: body.targetSessionId ?? null,
        fromSessionId: s.sessionId,
      })
      return { success: true, delivered }
    }
  )
  .post(
    "/cast/state",
    {
      body: BorealisLibraryModel.castStateBody,
      detail: { summary: "Broadcast active playback state to user's other devices", tags: ["Borealis Library - Cast"] },
    },
    async ({ body, session: s }) => {
      const user = s.requireUser()
      wsHub.sendToUser(user.id, "borealis:playback:state", {
        ...body,
        fromSessionId: s.sessionId,
      })
      return { success: true }
    }
  )
  .post(
    "/cast/command",
    {
      body: BorealisLibraryModel.castCommandBody,
      detail: { summary: "Send remote playback control command to active device", tags: ["Borealis Library - Cast"] },
    },
    async ({ body, session: s }) => {
      const user = s.requireUser()
      const delivered = wsHub.sendToUser(user.id, "borealis:playback:command", {
        ...body,
        fromSessionId: s.sessionId,
      })
      return { success: true, delivered }
    }
  )

export const borealisLibrary = new Elysia({
  name: "app:borealis:library",
  prefix: "/borealis/library",
})
  .use(adminRoutes)
  .use(userRoutes)
  .use(playbackRoutes)
