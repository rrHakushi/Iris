import { t } from "elysia"

export const BorealisLibraryModel = {
  libraryIdParam: t.Object({
    libraryId: t.String({ minLength: 1 }),
  }),

  itemParams: t.Object({
    libraryId: t.String({ minLength: 1 }),
    itemId: t.String({ minLength: 1 }),
  }),

  fileIdParam: t.Object({
    fileId: t.String({ minLength: 1 }),
  }),

  subtitleParams: t.Object({
    fileId: t.String({ minLength: 1 }),
    trackIndex: t.String({ minLength: 1 }),
  }),

  byMediaParams: t.Object({
    mediaType: t.Union([
      t.Literal("anime"),
      t.Literal("tv"),
      t.Literal("movie"),
      t.Literal("book"),
      t.Literal("ANIME"),
      t.Literal("TV"),
      t.Literal("MOVIE"),
      t.Literal("BOOK"),
    ]),
    mediaId: t.Numeric({ minimum: 1 }),
  }),

  createLibraryBody: t.Object({
    name: t.String({ minLength: 1, maxLength: 80 }),
    type: t.Union([t.Literal("ANIME"), t.Literal("TV"), t.Literal("MOVIE"), t.Literal("BOOK")]),
    paths: t.Optional(t.Array(t.String())),
    icon: t.Optional(t.Nullable(t.String())),
    scrobbleThreshold: t.Optional(t.Integer({ minimum: 1, maximum: 100 })),
    autoWatch: t.Optional(t.Boolean()),
    scanIntervalMinutes: t.Optional(t.Integer({ minimum: 0, maximum: 10080 })),
    isPublic: t.Optional(t.Boolean()),
    allowedUserIds: t.Optional(t.Array(t.String())),
  }),

  updateLibraryBody: t.Object({
    name: t.Optional(t.String({ minLength: 1, maxLength: 80 })),
    type: t.Optional(t.Union([t.Literal("ANIME"), t.Literal("TV"), t.Literal("MOVIE"), t.Literal("BOOK")])),
    paths: t.Optional(t.Array(t.String())),
    icon: t.Optional(t.Nullable(t.String())),
    order: t.Optional(t.Integer({ minimum: 0 })),
    scrobbleThreshold: t.Optional(t.Integer({ minimum: 1, maximum: 100 })),
    autoWatch: t.Optional(t.Boolean()),
    scanIntervalMinutes: t.Optional(t.Integer({ minimum: 0, maximum: 10080 })),
    isPublic: t.Optional(t.Boolean()),
    allowedUserIds: t.Optional(t.Array(t.String())),
  }),

  itemsQuery: t.Object({
    q: t.Optional(t.String()),
    page: t.Optional(t.Numeric({ minimum: 1 })),
    limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
    sort: t.Optional(t.Union([t.Literal("title"), t.Literal("recent"), t.Literal("year")])),
  }),

  browseFsQuery: t.Object({
    path: t.Optional(t.String()),
  }),

  fixMatchBody: t.Object({
    mediaType: t.Union([t.Literal("ANIME"), t.Literal("TV"), t.Literal("MOVIE"), t.Literal("BOOK")]),
    mediaId: t.Integer({ minimum: 1 }),
    seasonNumber: t.Optional(t.Nullable(t.Integer({ minimum: 0 }))),
    lockMatch: t.Optional(t.Boolean()),
  }),

  streamQuery: t.Object({
    mode: t.Optional(t.Union([t.Literal("direct"), t.Literal("remux")])),
    audioTrack: t.Optional(t.Numeric({ minimum: 0 })),
    audioFallback: t.Optional(t.Union([t.Literal("copy"), t.Literal("aac")])),
    start: t.Optional(t.Numeric({ minimum: 0 })),
  }),

  progressBody: t.Object({
    positionSec: t.Number({ minimum: 0 }),
    durationSec: t.Optional(t.Number({ minimum: 0 })),
  }),

  preferencesBody: t.Object({
    autoTrackEnabled: t.Optional(t.Boolean()),
    preferredAudioLang: t.Optional(t.Nullable(t.String({ maxLength: 16 }))),
    preferredSubLang: t.Optional(t.Nullable(t.String({ maxLength: 16 }))),
    autoplayNext: t.Optional(t.Boolean()),
  }),

  castBody: t.Object({
    fileId: t.String({ minLength: 1 }),
    positionSec: t.Optional(t.Number({ minimum: 0 })),
    targetSessionId: t.Optional(t.String()),
  }),

  castStateBody: t.Object({
    active: t.Boolean(),
    fileId: t.Optional(t.String()),
    title: t.Optional(t.String()),
    subtitle: t.Optional(t.String()),
    playing: t.Optional(t.Boolean()),
    positionSec: t.Optional(t.Number({ minimum: 0 })),
    durationSec: t.Optional(t.Number({ minimum: 0 })),
    volume: t.Optional(t.Number({ minimum: 0, maximum: 2 })),
    deviceName: t.Optional(t.String()),
  }),

  castCommandBody: t.Object({
    command: t.Union([t.Literal("play"), t.Literal("pause"), t.Literal("seek"), t.Literal("stop"), t.Literal("volume")]),
    positionSec: t.Optional(t.Number({ minimum: 0 })),
    volume: t.Optional(t.Number({ minimum: 0, maximum: 2 })),
    targetSessionId: t.Optional(t.String()),
  }),
}
