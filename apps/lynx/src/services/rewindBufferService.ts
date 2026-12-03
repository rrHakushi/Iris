import { prisma } from "@NamelessLiberty/db"

export interface UserStatDelta {
  messagesSent: number
  messagesEdited: number
  messagesDeleted: number
  totalWordCount: bigint
  totalCharCount: bigint
  commandsUsed: number
  totalVoiceSeconds: number
  longestVcSessionSeconds: number
  voiceChannelSeconds: Record<string, number>
  companionSeconds: Record<string, number>
  activeChannelCounts: Record<string, number>
  hourlyCounts: Record<number, number>
  dailyCounts: Record<number, number>
  reactionsAdded: number
  reactionsReceived: number
  mentionsSent: number
  mentionsReceived: number
  attachmentsSent: number
  mediaCount: number
  stickersSent: number
  gifsSent: number
  linksShared: number
  vcJoinsCount: number
  soloVcSeconds: number
  streamingSeconds: number
  cameraSeconds: number
  mutedSeconds: number
  deafenedSeconds: number
  onlineSeconds: number
  idleSeconds: number
  dndSeconds: number
  invitesCount: number
  messagesClearedCount: number
  moderationActionsCount: number
  gameSeconds: Record<string, number>
  spotifySeconds: number
  spotifyTracks: Record<string, number>
  spotifyArtists: Record<string, number>
  customStatuses: Record<string, number>
  boostingSeconds: number
  isBooster: boolean
  emojiCounts: Record<string, number>
  reactionEmojiCounts: Record<string, number>
  reactionEmojiReceivedCounts: Record<string, number>
  commandCounts: Record<string, number>
  activeDates: Set<string>
}

class RewindBufferService {
  private buffer = new Map<string, UserStatDelta>()
  private activeVoiceSessions = new Map<
    string,
    {
      joinedAt: Date
      stateUpdatedAt: Date
      channelId: string
      guildId: string
      userId: string
      isStreaming: boolean
      isCamera: boolean
      isMuted: boolean
      isDeafened: boolean
      isSolo: boolean
    }
  >()
  private activePresenceSessions = new Map<
    string,
    { status: string; changedAt: Date }
  >()
  private activeGameSessions = new Map<
    string,
    { gameName: string; startedAt: Date }
  >()
  private activeSpotifySessions = new Map<
    string,
    { track: string; artist: string; startedAt: Date }
  >()

  public isTrackingDisabled(): boolean {
    const val = process.env.LYNX_DISABLE_TRACKING
    return val === "true" || val === "1"
  }

  private getOrCreateDelta(
    guildId: string,
    userId: string,
    year: number = new Date().getFullYear()
  ): UserStatDelta {
    const key = `${guildId}:${userId}:${year}`
    let delta = this.buffer.get(key)
    if (!delta) {
      delta = {
        messagesSent: 0,
        messagesEdited: 0,
        messagesDeleted: 0,
        totalWordCount: BigInt(0),
        totalCharCount: BigInt(0),
        commandsUsed: 0,
        totalVoiceSeconds: 0,
        longestVcSessionSeconds: 0,
        voiceChannelSeconds: {},
        companionSeconds: {},
        activeChannelCounts: {},
        hourlyCounts: {},
        dailyCounts: {},
        reactionsAdded: 0,
        reactionsReceived: 0,
        mentionsSent: 0,
        mentionsReceived: 0,
        attachmentsSent: 0,
        mediaCount: 0,
        stickersSent: 0,
        gifsSent: 0,
        linksShared: 0,
        vcJoinsCount: 0,
        soloVcSeconds: 0,
        streamingSeconds: 0,
        cameraSeconds: 0,
        mutedSeconds: 0,
        deafenedSeconds: 0,
        onlineSeconds: 0,
        idleSeconds: 0,
        dndSeconds: 0,
        invitesCount: 0,
        messagesClearedCount: 0,
        moderationActionsCount: 0,
        gameSeconds: {},
        spotifySeconds: 0,
        spotifyTracks: {},
        spotifyArtists: {},
        customStatuses: {},
        boostingSeconds: 0,
        isBooster: false,
        emojiCounts: {},
        reactionEmojiCounts: {},
        reactionEmojiReceivedCounts: {},
        commandCounts: {},
        activeDates: new Set<string>(),
      }
      this.buffer.set(key, delta)
    }
    return delta
  }

  private recordActiveDate(delta: UserStatDelta, date: Date = new Date()) {
    delta.activeDates.add(date.toISOString().slice(0, 10))
  }

  public recordMessageSent(params: {
    guildId: string
    userId: string
    channelId: string
    content: string
    mentionsCount: number
    attachmentsCount?: number
    mediaCount?: number
    stickersCount?: number
    gifsCount?: number
    linksCount?: number
  }) {
    if (this.isTrackingDisabled()) return
    const now = new Date()
    const year = now.getFullYear()
    const hour = now.getHours()
    const day = now.getDay()

    const delta = this.getOrCreateDelta(params.guildId, params.userId, year)
    this.recordActiveDate(delta, now)
    delta.messagesSent += 1
    delta.totalCharCount += BigInt(params.content.length)

    if (params.attachmentsCount)
      delta.attachmentsSent += params.attachmentsCount
    if (params.mediaCount) delta.mediaCount += params.mediaCount
    if (params.stickersCount) delta.stickersSent += params.stickersCount
    if (params.gifsCount) delta.gifsSent += params.gifsCount
    if (params.linksCount) delta.linksShared += params.linksCount

    const words = params.content.trim().split(/\s+/).filter(Boolean).length
    delta.totalWordCount += BigInt(words)

    delta.activeChannelCounts[params.channelId] =
      (delta.activeChannelCounts[params.channelId] || 0) + 1
    delta.hourlyCounts[hour] = (delta.hourlyCounts[hour] || 0) + 1
    delta.dailyCounts[day] = (delta.dailyCounts[day] || 0) + 1
    delta.mentionsSent += params.mentionsCount

    // Extract emojis (both Discord custom emojis and unicode emojis)
    const discordEmojiRegex = /<a?:(\w+):(\d+)>/g
    let match: RegExpExecArray | null
    while ((match = discordEmojiRegex.exec(params.content)) !== null) {
      const emojiStr = `<:${match[1]}:${match[2]}>`
      delta.emojiCounts[emojiStr] = (delta.emojiCounts[emojiStr] || 0) + 1
    }

    const unicodeEmojiRegex = /\p{Extended_Pictographic}/gu
    const unicodeMatches = params.content.match(unicodeEmojiRegex)
    if (unicodeMatches) {
      for (const emoji of unicodeMatches) {
        delta.emojiCounts[emoji] = (delta.emojiCounts[emoji] || 0) + 1
      }
    }
  }

  public recordMessageEdited(guildId: string, userId: string) {
    if (this.isTrackingDisabled()) return
    const delta = this.getOrCreateDelta(guildId, userId)
    delta.messagesEdited += 1
  }

  public recordMessageDeleted(guildId: string, userId: string) {
    if (this.isTrackingDisabled()) return
    const delta = this.getOrCreateDelta(guildId, userId)
    delta.messagesDeleted += 1
  }

  public recordReaction(
    guildId: string,
    reactorUserId: string,
    authorUserId?: string,
    emoji?: string
  ) {
    if (this.isTrackingDisabled()) return
    const now = new Date()
    const year = now.getFullYear()
    const reactorDelta = this.getOrCreateDelta(guildId, reactorUserId, year)
    this.recordActiveDate(reactorDelta, now)
    reactorDelta.reactionsAdded += 1
    if (emoji) {
      reactorDelta.reactionEmojiCounts[emoji] =
        (reactorDelta.reactionEmojiCounts[emoji] || 0) + 1
    }

    if (authorUserId && authorUserId !== reactorUserId) {
      const authorDelta = this.getOrCreateDelta(guildId, authorUserId, year)
      authorDelta.reactionsReceived += 1
      if (emoji) {
        authorDelta.reactionEmojiReceivedCounts[emoji] =
          (authorDelta.reactionEmojiReceivedCounts[emoji] || 0) + 1
      }
    }
  }

  public recordMentionReceived(
    guildId: string,
    mentionedUserId: string,
    count: number = 1
  ) {
    if (this.isTrackingDisabled()) return
    const delta = this.getOrCreateDelta(guildId, mentionedUserId)
    delta.mentionsReceived += count
  }

  public recordCommandUsage(
    guildId: string,
    userId: string,
    commandName: string
  ) {
    if (this.isTrackingDisabled()) return
    const now = new Date()
    const delta = this.getOrCreateDelta(guildId, userId, now.getFullYear())
    this.recordActiveDate(delta, now)
    delta.commandsUsed += 1
    delta.commandCounts[commandName] =
      (delta.commandCounts[commandName] || 0) + 1
  }

  public handleVoiceJoin(
    guildId: string,
    userId: string,
    channelId: string,
    state?: {
      isStreaming?: boolean
      isCamera?: boolean
      isMuted?: boolean
      isDeafened?: boolean
      isSolo?: boolean
    }
  ) {
    if (this.isTrackingDisabled()) return
    const key = `${guildId}:${userId}`
    const now = new Date()
    const delta = this.getOrCreateDelta(guildId, userId, now.getFullYear())
    this.recordActiveDate(delta, now)
    delta.vcJoinsCount += 1

    this.activeVoiceSessions.set(key, {
      joinedAt: now,
      stateUpdatedAt: now,
      channelId,
      guildId,
      userId,
      isStreaming: !!state?.isStreaming,
      isCamera: !!state?.isCamera,
      isMuted: !!state?.isMuted,
      isDeafened: !!state?.isDeafened,
      isSolo: !!state?.isSolo,
    })
  }

  public handleVoiceUpdate(
    guildId: string,
    userId: string,
    channelId: string,
    state: {
      isStreaming?: boolean
      isCamera?: boolean
      isMuted?: boolean
      isDeafened?: boolean
      isSolo?: boolean
    }
  ) {
    if (this.isTrackingDisabled()) return
    const key = `${guildId}:${userId}`
    const session = this.activeVoiceSessions.get(key)
    if (!session) {
      this.handleVoiceJoin(guildId, userId, channelId, state)
      return
    }

    const now = new Date()
    const elapsedSeconds = Math.max(
      0,
      Math.floor((now.getTime() - session.stateUpdatedAt.getTime()) / 1000)
    )
    if (elapsedSeconds > 0) {
      const delta = this.getOrCreateDelta(
        guildId,
        userId,
        session.stateUpdatedAt.getFullYear()
      )
      if (session.isStreaming) delta.streamingSeconds += elapsedSeconds
      if (session.isCamera) delta.cameraSeconds += elapsedSeconds
      if (session.isMuted) delta.mutedSeconds += elapsedSeconds
      if (session.isDeafened) delta.deafenedSeconds += elapsedSeconds
      if (session.isSolo) delta.soloVcSeconds += elapsedSeconds
    }

    session.isStreaming = !!state.isStreaming
    session.isCamera = !!state.isCamera
    session.isMuted = !!state.isMuted
    session.isDeafened = !!state.isDeafened
    if (state.isSolo !== undefined) session.isSolo = state.isSolo
    session.stateUpdatedAt = now
  }

  public updateSoloState(guildId: string, userId: string, isSolo: boolean) {
    if (this.isTrackingDisabled()) return
    const key = `${guildId}:${userId}`
    const session = this.activeVoiceSessions.get(key)
    if (!session || session.isSolo === isSolo) return

    const now = new Date()
    const elapsedSeconds = Math.max(
      0,
      Math.floor((now.getTime() - session.stateUpdatedAt.getTime()) / 1000)
    )
    if (elapsedSeconds > 0) {
      const delta = this.getOrCreateDelta(
        guildId,
        userId,
        session.stateUpdatedAt.getFullYear()
      )
      if (session.isStreaming) delta.streamingSeconds += elapsedSeconds
      if (session.isCamera) delta.cameraSeconds += elapsedSeconds
      if (session.isMuted) delta.mutedSeconds += elapsedSeconds
      if (session.isDeafened) delta.deafenedSeconds += elapsedSeconds
      if (session.isSolo) delta.soloVcSeconds += elapsedSeconds
    }

    session.isSolo = isSolo
    session.stateUpdatedAt = now
  }

  public handleVoiceLeave(
    guildId: string,
    userId: string,
    otherMembersInVc: string[] = []
  ) {
    if (this.isTrackingDisabled()) return
    const key = `${guildId}:${userId}`
    const session = this.activeVoiceSessions.get(key)
    if (!session) return

    this.activeVoiceSessions.delete(key)

    const now = new Date()
    const durationSeconds = Math.max(
      0,
      Math.floor((now.getTime() - session.joinedAt.getTime()) / 1000)
    )
    const stateElapsedSeconds = Math.max(
      0,
      Math.floor((now.getTime() - session.stateUpdatedAt.getTime()) / 1000)
    )
    if (durationSeconds <= 0 && stateElapsedSeconds <= 0) return

    const year = session.joinedAt.getFullYear()
    const delta = this.getOrCreateDelta(guildId, userId, year)

    if (durationSeconds > 0) {
      delta.totalVoiceSeconds += durationSeconds
      if (durationSeconds > delta.longestVcSessionSeconds) {
        delta.longestVcSessionSeconds = durationSeconds
      }

      delta.voiceChannelSeconds[session.channelId] =
        (delta.voiceChannelSeconds[session.channelId] || 0) + durationSeconds

      for (const companionId of otherMembersInVc) {
        if (companionId !== userId) {
          delta.companionSeconds[companionId] =
            (delta.companionSeconds[companionId] || 0) + durationSeconds
        }
      }
    }

    if (stateElapsedSeconds > 0) {
      if (session.isStreaming) delta.streamingSeconds += stateElapsedSeconds
      if (session.isCamera) delta.cameraSeconds += stateElapsedSeconds
      if (session.isMuted) delta.mutedSeconds += stateElapsedSeconds
      if (session.isDeafened) delta.deafenedSeconds += stateElapsedSeconds
      if (session.isSolo) delta.soloVcSeconds += stateElapsedSeconds
    }
  }

  public handlePresenceChange(
    guildId: string,
    userId: string,
    newStatus: string
  ) {
    if (this.isTrackingDisabled()) return
    const key = `${guildId}:${userId}`
    const prev = this.activePresenceSessions.get(key)
    const now = new Date()

    if (prev) {
      const durSec = Math.max(
        0,
        Math.floor((now.getTime() - prev.changedAt.getTime()) / 1000)
      )
      if (durSec > 0) {
        const delta = this.getOrCreateDelta(
          guildId,
          userId,
          prev.changedAt.getFullYear()
        )
        if (prev.status === "online") delta.onlineSeconds += durSec
        else if (prev.status === "idle") delta.idleSeconds += durSec
        else if (prev.status === "dnd") delta.dndSeconds += durSec
      }
    }

    this.activePresenceSessions.set(key, {
      status: newStatus,
      changedAt: now,
    })
  }

  public recordInvite(guildId: string, inviterUserId: string) {
    if (this.isTrackingDisabled()) return
    const delta = this.getOrCreateDelta(guildId, inviterUserId)
    delta.invitesCount += 1
  }

  public recordModerationAction(
    guildId: string,
    moderatorUserId: string,
    isClear: boolean = false
  ) {
    if (this.isTrackingDisabled()) return
    const delta = this.getOrCreateDelta(guildId, moderatorUserId)
    if (isClear) delta.messagesClearedCount += 1
    else delta.moderationActionsCount += 1
  }

  public recordCustomStatus(
    guildId: string,
    userId: string,
    statusText: string
  ) {
    if (this.isTrackingDisabled() || !statusText.trim()) return
    const delta = this.getOrCreateDelta(guildId, userId)
    delta.customStatuses[statusText] =
      (delta.customStatuses[statusText] || 0) + 1
  }

  public recordGameActivity(
    guildId: string,
    userId: string,
    gameName: string,
    durationSec: number
  ) {
    if (this.isTrackingDisabled() || durationSec <= 0) return
    const delta = this.getOrCreateDelta(guildId, userId)
    delta.gameSeconds[gameName] =
      (delta.gameSeconds[gameName] || 0) + durationSec
  }

  public recordSpotifyActivity(
    guildId: string,
    userId: string,
    track: string,
    artist: string,
    durationSec: number
  ) {
    if (this.isTrackingDisabled() || durationSec <= 0) return
    const delta = this.getOrCreateDelta(guildId, userId)
    delta.spotifySeconds += durationSec
    if (track)
      delta.spotifyTracks[track] = (delta.spotifyTracks[track] || 0) + 1
    if (artist)
      delta.spotifyArtists[artist] = (delta.spotifyArtists[artist] || 0) + 1
  }

  public recordBoost(guildId: string, userId: string, boostSec: number) {
    if (this.isTrackingDisabled()) return
    const delta = this.getOrCreateDelta(guildId, userId)
    delta.isBooster = true
    delta.boostingSeconds += boostSec
  }

  public async flushToDatabase(): Promise<void> {
    if (this.buffer.size === 0) return

    const snapshot = new Map(this.buffer)
    this.buffer.clear()

    for (const [key, delta] of snapshot.entries()) {
      const [guildId, userId, yearStr] = key.split(":")
      if (!guildId || !userId || !yearStr) continue
      const year = parseInt(yearStr, 10)

      try {
        const existing = await prisma.orm.public.LynxUserYearlyStats.where({
          guildId,
          userId,
          year,
        }).first()

        // Merge maps
        const mergedHourly: Record<string, number> =
          existing?.hourlyActivity &&
          typeof existing.hourlyActivity === "object"
            ? (existing.hourlyActivity as Record<string, number>)
            : {}
        for (const [h, count] of Object.entries(delta.hourlyCounts)) {
          mergedHourly[h] = (mergedHourly[h] || 0) + count
        }

        const mergedDaily: Record<string, number> =
          existing?.dailyActivity && typeof existing.dailyActivity === "object"
            ? (existing.dailyActivity as Record<string, number>)
            : {}
        for (const [d, count] of Object.entries(delta.dailyCounts)) {
          mergedDaily[d] = (mergedDaily[d] || 0) + count
        }

        const mergedEmojis: Record<string, number> =
          existing?.topEmojis && typeof existing.topEmojis === "object"
            ? (existing.topEmojis as Record<string, number>)
            : {}
        for (const [emoji, count] of Object.entries(delta.emojiCounts)) {
          mergedEmojis[emoji] = (mergedEmojis[emoji] || 0) + count
        }

        const mergedReactionEmojis: Record<string, number> =
          existing?.topReactionEmojis &&
          typeof existing.topReactionEmojis === "object"
            ? (existing.topReactionEmojis as Record<string, number>)
            : {}
        for (const [emoji, count] of Object.entries(
          delta.reactionEmojiCounts
        )) {
          mergedReactionEmojis[emoji] =
            (mergedReactionEmojis[emoji] || 0) + count
        }

        const mergedReactionEmojisReceived: Record<string, number> =
          existing?.topReactionEmojisReceived &&
          typeof existing.topReactionEmojisReceived === "object"
            ? (existing.topReactionEmojisReceived as Record<string, number>)
            : {}
        for (const [emoji, count] of Object.entries(
          delta.reactionEmojiReceivedCounts
        )) {
          mergedReactionEmojisReceived[emoji] =
            (mergedReactionEmojisReceived[emoji] || 0) + count
        }

        // Calculate active days & streaks
        let activeDaysCount = existing?.activeDaysCount ?? 0
        let currentStreak = existing?.activeStreakDays ?? 0
        let longestStreak = existing?.longestStreakDays ?? 0
        let lastActiveDate: string | null = existing?.lastActiveDate ?? null

        const sortedDates = Array.from(delta.activeDates).sort()
        for (const dateStr of sortedDates) {
          if (lastActiveDate === dateStr) continue
          activeDaysCount += 1
          if (lastActiveDate) {
            const prevMs = Date.parse(`${lastActiveDate}T00:00:00Z`)
            const currMs = Date.parse(`${dateStr}T00:00:00Z`)
            const diffDays = Math.round((currMs - prevMs) / 86400000)
            currentStreak = diffDays === 1 ? currentStreak + 1 : 1
          } else {
            currentStreak = 1
          }
          if (currentStreak > longestStreak) {
            longestStreak = currentStreak
          }
          lastActiveDate = dateStr
        }

        const mergedGames: Record<string, number> =
          existing?.gameActivity && typeof existing.gameActivity === "object"
            ? (existing.gameActivity as Record<string, number>)
            : {}
        for (const [g, sec] of Object.entries(delta.gameSeconds)) {
          mergedGames[g] = (mergedGames[g] || 0) + sec
        }

        const mergedSpotifyTracks: Record<string, number> =
          existing?.spotifyTracks && typeof existing.spotifyTracks === "object"
            ? (existing.spotifyTracks as Record<string, number>)
            : {}
        for (const [t, cnt] of Object.entries(delta.spotifyTracks)) {
          mergedSpotifyTracks[t] = (mergedSpotifyTracks[t] || 0) + cnt
        }

        const mergedSpotifyArtists: Record<string, number> =
          existing?.spotifyArtists &&
          typeof existing.spotifyArtists === "object"
            ? (existing.spotifyArtists as Record<string, number>)
            : {}
        for (const [a, cnt] of Object.entries(delta.spotifyArtists)) {
          mergedSpotifyArtists[a] = (mergedSpotifyArtists[a] || 0) + cnt
        }

        const mergedStatuses: Record<string, number> =
          existing?.customStatusQuotes &&
          typeof existing.customStatusQuotes === "object"
            ? (existing.customStatusQuotes as Record<string, number>)
            : {}
        for (const [st, cnt] of Object.entries(delta.customStatuses)) {
          mergedStatuses[st] = (mergedStatuses[st] || 0) + cnt
        }

        // Calculate top game
        let topGame: string | null = existing?.topGameName ?? null
        let maxGameSec = existing?.topGameSeconds ?? 0
        for (const [g, sec] of Object.entries(mergedGames)) {
          if (sec > maxGameSec) {
            maxGameSec = sec
            topGame = g
          }
        }

        // Calculate top spotify track & artist
        let topTrack: string | null = existing?.topSpotifyTrack ?? null
        let maxTrackCnt = 0
        for (const [t, cnt] of Object.entries(mergedSpotifyTracks)) {
          if (cnt > maxTrackCnt) {
            maxTrackCnt = cnt
            topTrack = t
          }
        }

        let topArtist: string | null = existing?.topSpotifyArtist ?? null
        let maxArtistCnt = 0
        for (const [a, cnt] of Object.entries(mergedSpotifyArtists)) {
          if (cnt > maxArtistCnt) {
            maxArtistCnt = cnt
            topArtist = a
          }
        }

        // Calculate peak hour and day
        let peakHour: number | null = existing?.peakHourOfDay ?? null
        let maxHourCount = 0
        for (const [h, c] of Object.entries(mergedHourly)) {
          if (c > maxHourCount) {
            maxHourCount = c
            peakHour = parseInt(h, 10)
          }
        }

        let peakDay: number | null = existing?.peakDayOfWeek ?? null
        let maxDayCount = 0
        for (const [d, c] of Object.entries(mergedDaily)) {
          if (c > maxDayCount) {
            maxDayCount = c
            peakDay = parseInt(d, 10)
          }
        }

        // Calculate top channel
        let topChannelId: string | null = existing?.mostActiveChannelId ?? null
        if (Object.keys(delta.activeChannelCounts).length > 0) {
          let maxCount = 0
          for (const [chId, cnt] of Object.entries(delta.activeChannelCounts)) {
            if (cnt > maxCount) {
              maxCount = cnt
              topChannelId = chId
            }
          }
        }

        // Calculate top voice channel & top companion
        let topVoiceChId: string | null = existing?.topVoiceChannelId ?? null
        if (Object.keys(delta.voiceChannelSeconds).length > 0) {
          let maxSec = 0
          for (const [vChId, sec] of Object.entries(
            delta.voiceChannelSeconds
          )) {
            if (sec > maxSec) {
              maxSec = sec
              topVoiceChId = vChId
            }
          }
        }

        let topCompanionId: string | null =
          existing?.topVcCompanionUserId ?? null
        if (Object.keys(delta.companionSeconds).length > 0) {
          let maxSec = 0
          for (const [compUser, sec] of Object.entries(
            delta.companionSeconds
          )) {
            if (sec > maxSec) {
              maxSec = sec
              topCompanionId = compUser
            }
          }
        }

        const longestVc = Math.max(
          existing?.longestVcSessionSeconds ?? 0,
          delta.longestVcSessionSeconds
        )

        const sharedFields = {
          longestVcSessionSeconds: longestVc,
          topVoiceChannelId: topVoiceChId,
          topVcCompanionUserId: topCompanionId,
          mostActiveChannelId: topChannelId,
          peakHourOfDay: peakHour,
          peakDayOfWeek: peakDay,
          topGameName: topGame,
          topGameSeconds: maxGameSec,
          gameActivity: mergedGames,
          topSpotifyTrack: topTrack,
          topSpotifyArtist: topArtist,
          spotifyTracks: mergedSpotifyTracks,
          spotifyArtists: mergedSpotifyArtists,
          customStatusQuotes: mergedStatuses,
          isBooster: delta.isBooster,
          topEmojis: mergedEmojis,
          topReactionEmojis: mergedReactionEmojis,
          topReactionEmojisReceived: mergedReactionEmojisReceived,
          activeDaysCount,
          activeStreakDays: currentStreak,
          longestStreakDays: longestStreak,
          lastActiveDate,
          hourlyActivity: mergedHourly,
          dailyActivity: mergedDaily,
        }

        if (existing) {
          await prisma.orm.public.LynxUserYearlyStats.where({
            id: existing.id,
          }).update({
            ...sharedFields,
            messagesSent: existing.messagesSent + delta.messagesSent,
            messagesEdited: existing.messagesEdited + delta.messagesEdited,
            messagesDeleted: existing.messagesDeleted + delta.messagesDeleted,
            totalWordCount:
              BigInt(existing.totalWordCount) + delta.totalWordCount,
            totalCharCount:
              BigInt(existing.totalCharCount) + delta.totalCharCount,
            commandsUsed: existing.commandsUsed + delta.commandsUsed,
            totalVoiceSeconds:
              existing.totalVoiceSeconds + delta.totalVoiceSeconds,
            reactionsAdded: existing.reactionsAdded + delta.reactionsAdded,
            reactionsReceived:
              existing.reactionsReceived + delta.reactionsReceived,
            mentionsSent: existing.mentionsSent + delta.mentionsSent,
            mentionsReceived:
              existing.mentionsReceived + delta.mentionsReceived,
            attachmentsSent: existing.attachmentsSent + delta.attachmentsSent,
            mediaCount: existing.mediaCount + delta.mediaCount,
            stickersSent: existing.stickersSent + delta.stickersSent,
            gifsSent: existing.gifsSent + delta.gifsSent,
            linksShared: existing.linksShared + delta.linksShared,
            vcJoinsCount: existing.vcJoinsCount + delta.vcJoinsCount,
            soloVcSeconds: existing.soloVcSeconds + delta.soloVcSeconds,
            streamingSeconds:
              existing.streamingSeconds + delta.streamingSeconds,
            cameraSeconds: existing.cameraSeconds + delta.cameraSeconds,
            mutedSeconds: existing.mutedSeconds + delta.mutedSeconds,
            deafenedSeconds: existing.deafenedSeconds + delta.deafenedSeconds,
            onlineSeconds: existing.onlineSeconds + delta.onlineSeconds,
            idleSeconds: existing.idleSeconds + delta.idleSeconds,
            dndSeconds: existing.dndSeconds + delta.dndSeconds,
            invitesCount: existing.invitesCount + delta.invitesCount,
            messagesClearedCount:
              existing.messagesClearedCount + delta.messagesClearedCount,
            moderationActionsCount:
              existing.moderationActionsCount + delta.moderationActionsCount,
            spotifySeconds: existing.spotifySeconds + delta.spotifySeconds,
            boostingSeconds: existing.boostingSeconds + delta.boostingSeconds,
          })
        } else {
          await prisma.orm.public.LynxUserYearlyStats.create({
            guildId,
            userId,
            year,
            ...sharedFields,
            messagesSent: delta.messagesSent,
            messagesEdited: delta.messagesEdited,
            messagesDeleted: delta.messagesDeleted,
            totalWordCount: delta.totalWordCount,
            totalCharCount: delta.totalCharCount,
            commandsUsed: delta.commandsUsed,
            totalVoiceSeconds: delta.totalVoiceSeconds,
            reactionsAdded: delta.reactionsAdded,
            reactionsReceived: delta.reactionsReceived,
            mentionsSent: delta.mentionsSent,
            mentionsReceived: delta.mentionsReceived,
            attachmentsSent: delta.attachmentsSent,
            mediaCount: delta.mediaCount,
            stickersSent: delta.stickersSent,
            gifsSent: delta.gifsSent,
            linksShared: delta.linksShared,
            vcJoinsCount: delta.vcJoinsCount,
            soloVcSeconds: delta.soloVcSeconds,
            streamingSeconds: delta.streamingSeconds,
            cameraSeconds: delta.cameraSeconds,
            mutedSeconds: delta.mutedSeconds,
            deafenedSeconds: delta.deafenedSeconds,
            onlineSeconds: delta.onlineSeconds,
            idleSeconds: delta.idleSeconds,
            dndSeconds: delta.dndSeconds,
            invitesCount: delta.invitesCount,
            messagesClearedCount: delta.messagesClearedCount,
            moderationActionsCount: delta.moderationActionsCount,
            spotifySeconds: delta.spotifySeconds,
            boostingSeconds: delta.boostingSeconds,
          })
        }

        // Upsert LynxCommandUsage
        for (const [cmdName, cnt] of Object.entries(delta.commandCounts)) {
          const existingCmd = await prisma.orm.public.LynxCommandUsage.where({
            guildId,
            userId,
            year,
            commandName: cmdName,
          }).first()
          if (existingCmd) {
            await prisma.orm.public.LynxCommandUsage.where({
              id: existingCmd.id,
            }).update({ count: existingCmd.count + cnt })
          } else {
            await prisma.orm.public.LynxCommandUsage.create({
              guildId,
              userId,
              year,
              commandName: cmdName,
              count: cnt,
            })
          }
        }
      } catch (err) {
        console.error(
          `[RewindBuffer] Failed to flush stats for key ${key}:`,
          err
        )
      }
    }
  }
}

export const rewindBuffer = new RewindBufferService()
