import { describe, expect, it } from "bun:test"
import path from "node:path"
import { defaultMediaParser, discoverSidecarSubtitles } from "../library.parser"
import { assertAllowedMediaPath } from "../library.constants"

describe("Borealis Library Parser", () => {
  it("parses Jellyfin / Radarr movie layout with external ID tags", () => {
    const root = "/media/movies"
    const file = "/media/movies/Inception (2010)/Inception (2010) [tmdbid-27205] [1080p x265].mkv"
    const parsed = defaultMediaParser.parseFile(file, root, "MOVIE")

    expect(parsed.title).toBe("Inception")
    expect(parsed.year).toBe(2010)
    expect(parsed.externalIds.tmdbId).toBe(27205)
  })

  it("parses flat YIFY-style movie filenames with bare year cleanly", () => {
    const root = "/media/movies"
    const m1 = defaultMediaParser.parseFile("/media/movies/Iron.Man.2008.1080p.BrRip.x264.YIFY.mp4", root, "MOVIE")
    const m2 = defaultMediaParser.parseFile("/media/movies/Iron.Man.2.2010.1080p.BrRip.x264.YIFY.mp4", root, "MOVIE")

    expect(m1.title).toBe("Iron Man")
    expect(m1.year).toBe(2008)
    expect(m2.title).toBe("Iron Man 2")
    expect(m2.year).toBe(2010)
  })

  it("parses Jellyfin / Sonarr TV layout with Season folder and multi-episode", () => {
    const root = "/media/tv"
    const file = "/media/tv/Severance (2022) [tvdbid-371980]/Season 01/Severance - S01E01-E02 - Good News About Hell.mkv"
    const parsed = defaultMediaParser.parseFile(file, root, "TV")

    expect(parsed.title).toBe("Severance")
    expect(parsed.year).toBe(2022)
    expect(parsed.seasonNumber).toBe(1)
    expect(parsed.episodeNumber).toBe(1)
    expect(parsed.episodeEndNumber).toBe(2)
    expect(parsed.episodeTitle).toBe("Good News About Hell")
    expect(parsed.externalIds.tvdbId).toBe(371980)
  })

  it("parses Specials folder as season 0", () => {
    const root = "/media/tv"
    const file = "/media/tv/Show (2020)/Specials/Show - S00E01 - Pilot.mkv"
    const parsed = defaultMediaParser.parseFile(file, root, "TV")

    expect(parsed.seasonNumber).toBe(0)
    expect(parsed.episodeNumber).toBe(1)
  })

  it("parses Anime fansub naming", () => {
    const root = "/media/anime"
    const file = "/media/anime/Frieren [anilist-154587]/[SubsPlease] Sousou no Frieren - 12 (1080p) [HEVC].mkv"
    const parsed = defaultMediaParser.parseFile(file, root, "ANIME")

    expect(parsed.title).toBe("Frieren")
    expect(parsed.episodeNumber).toBe(12)
    expect(parsed.externalIds.anilistId).toBe(154587)
  })

  it("discovers matching sidecar subtitle files", () => {
    const video = "/media/anime/Show/Show - 01.mkv"
    const siblings = [
      "/media/anime/Show/Show - 01.mkv",
      "/media/anime/Show/Show - 01.en.forced.ass",
      "/media/anime/Show/Show - 01.ja.srt",
      "/media/anime/Show/Show - 02.en.srt",
    ]
    const subs = discoverSidecarSubtitles(video, siblings)
    expect(subs.length).toBe(2)
    expect(subs[0]).toMatchObject({ format: "ass", language: "en", isForced: true })
    expect(subs[1]).toMatchObject({ format: "srt", language: "ja", isForced: false })
  })
})

describe("Media Root Path Containment", () => {
  it("rejects path traversal outside allowed roots", () => {
    process.env.MEDIA_ALLOWED_ROOTS = "/media"
    expect(() => assertAllowedMediaPath("/media/../etc/passwd")).toThrow()
    expect(assertAllowedMediaPath("/media/anime")).toBe(path.resolve("/media/anime"))
  })
})
