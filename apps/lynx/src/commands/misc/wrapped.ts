import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  ChatInputCommandInteraction,
  ComponentType,
  EmbedBuilder,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from "discord.js"
import { Command } from "../../structures/Command"
import { and } from "@NamelessLiberty/db"
import { client } from "../../index"
import { rewindBuffer } from "../../services/rewindBufferService"

export default class WrappedCommand extends Command {
  constructor() {
    super({
      name: "wrapped",
      description: "View your personal or server's Yearly Wrapped slides.",
      category: "Misc",
      cooldown: 5,
      nsfw: false,
      clientPermissions: ["SendMessages", "EmbedLinks"],
      userPermissions: ["SendMessages", "UseApplicationCommands"],
      dev: client.mode,
      enabled: true,
      cooldownFilteredUsers: [],
      serverOnly: [],
      userOnly: [],
      allowDm: false,
      docs: "Interactive Yearly Wrapped showing personal and server activity stats.",
      options: [
        {
          name: "user",
          description: "Target user for personal wrapped",
          type: 6, // USER
          required: false,
        },
        {
          name: "year",
          description: "Year to view (defaults to current year)",
          type: 4, // INTEGER
          required: false,
        },
        {
          name: "config_channel",
          description: "Admin: Set the wrapped announcement channel",
          type: 7, // CHANNEL
          channelTypes: [0], // GUILD_TEXT
          required: false,
        },
      ],
    })
  }

  async slashCommandExecute(interaction: ChatInputCommandInteraction) {
    if (!interaction.guildId) {
      await interaction.reply({
        content: "The `/wrapped` command can only be used inside a server.",
        flags: MessageFlags.Ephemeral,
      })
      return
    }

    const configChannel = interaction.options.getChannel("config_channel")
    if (configChannel) {
      if (
        !interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)
      ) {
        await interaction.reply({
          content:
            "❌ You need Administrator permissions to configure the wrapped announcement channel.",
          flags: MessageFlags.Ephemeral,
        })
        return
      }

      const existingConfig =
        await this.client.prisma.orm.public.LynxRewindConfig.where({
          guildId: interaction.guildId,
        }).first()
      if (existingConfig) {
        await this.client.prisma.orm.public.LynxRewindConfig.where({
          guildId: interaction.guildId,
        }).update({ announcementChannelId: configChannel.id })
      } else {
        await this.client.prisma.orm.public.LynxRewindConfig.create({
          guildId: interaction.guildId,
          announcementChannelId: configChannel.id,
        })
      }

      await interaction.reply({
        content: `✅ Wrapped announcement channel configured to <#${configChannel.id}>.`,
        flags: MessageFlags.Ephemeral,
      })
      return
    }

    // Flush pending memory buffer to DB so stats are 100% up-to-date
    await rewindBuffer.flushToDatabase()

    const year =
      interaction.options.getInteger("year") || new Date().getFullYear()
    const explicitUser = interaction.options.getUser("user")

    // If NO user argument was provided, show full Server Wrapped stats!
    if (!explicitUser) {
      await this.showServerWrapped(interaction, year)
      return
    }

    // If user argument was provided, show personal Wrapped slides for that user
    await this.showPersonalWrapped(interaction, explicitUser, year)
  }

  private async showServerWrapped(
    interaction: ChatInputCommandInteraction,
    year: number
  ) {
    const guild = interaction.guild!
    const guildId = interaction.guildId!
    const totals =
      await this.client.prisma.orm.public.LynxUserYearlyStats.where({
        guildId,
        year,
      }).aggregate((a) => ({
        messagesSent: a.sum("messagesSent"),
        messagesEdited: a.sum("messagesEdited"),
        messagesDeleted: a.sum("messagesDeleted"),
        totalWordCount: a.sumBigInt("totalWordCount"),
        totalCharCount: a.sumBigInt("totalCharCount"),
        totalVoiceSeconds: a.sum("totalVoiceSeconds"),
        vcJoinsCount: a.sum("vcJoinsCount"),
        soloVcSeconds: a.sum("soloVcSeconds"),
        commandsUsed: a.sum("commandsUsed"),
        reactionsAdded: a.sum("reactionsAdded"),
        reactionsReceived: a.sum("reactionsReceived"),
        mentionsSent: a.sum("mentionsSent"),
        attachmentsSent: a.sum("attachmentsSent"),
        mediaCount: a.sum("mediaCount"),
        stickersSent: a.sum("stickersSent"),
        gifsSent: a.sum("gifsSent"),
        linksShared: a.sum("linksShared"),
        streamingSeconds: a.sum("streamingSeconds"),
        cameraSeconds: a.sum("cameraSeconds"),
        mutedSeconds: a.sum("mutedSeconds"),
        deafenedSeconds: a.sum("deafenedSeconds"),
        onlineSeconds: a.sum("onlineSeconds"),
        idleSeconds: a.sum("idleSeconds"),
        dndSeconds: a.sum("dndSeconds"),
        spotifySeconds: a.sum("spotifySeconds"),
        invitesCount: a.sum("invitesCount"),
        messagesClearedCount: a.sum("messagesClearedCount"),
        moderationActionsCount: a.sum("moderationActionsCount"),
      }))

    const msgCount = totals.messagesSent || 0
    const msgEdited = totals.messagesEdited || 0
    const msgDeleted = totals.messagesDeleted || 0
    const totalWords = totals.totalWordCount || BigInt(0)
    const totalChars = totals.totalCharCount || BigInt(0)

    const vcHours = Math.round((totals.totalVoiceSeconds || 0) / 3600)
    const streamHours = Math.round((totals.streamingSeconds || 0) / 3600)
    const cameraHours = Math.round((totals.cameraSeconds || 0) / 3600)
    const soloVcHours = Math.round((totals.soloVcSeconds || 0) / 3600)
    const mutedHours = Math.round((totals.mutedSeconds || 0) / 3600)
    const spotifyHours = Math.round((totals.spotifySeconds || 0) / 3600)

    const vcJoins = totals.vcJoinsCount || 0
    const cmdCount = totals.commandsUsed || 0
    const reactionCount = totals.reactionsAdded || 0
    const mediaTotal = (totals.attachmentsSent || 0) + (totals.mediaCount || 0)
    const stickersTotal = totals.stickersSent || 0
    const gifsTotal = totals.gifsSent || 0
    const linksTotal = totals.linksShared || 0
    const modActions = totals.moderationActionsCount || 0
    const clearedMsgs = totals.messagesClearedCount || 0

    const topBy = (
      field:
        | "messagesSent"
        | "totalVoiceSeconds"
        | "onlineSeconds"
        | "idleSeconds"
        | "dndSeconds"
        | "streamingSeconds"
        | "cameraSeconds"
        | "longestVcSessionSeconds"
        | "topGameSeconds"
        | "spotifySeconds"
        | "invitesCount"
        | "commandsUsed"
        | "longestStreakDays"
        | "activeDaysCount"
        | "vcJoinsCount"
        | "soloVcSeconds"
        | "mutedSeconds"
        | "reactionsAdded",
      requirePositive = true
    ) =>
      this.client.prisma.orm.public.LynxUserYearlyStats.where((s) =>
        requirePositive
          ? and(s.guildId.eq(guildId), s.year.eq(year), s[field].gt(0))
          : and(s.guildId.eq(guildId), s.year.eq(year))
      )
        .orderBy((s) => s[field].desc())
        .limit(5)
        .all()

    const [
      topChatters,
      topVcMembers,
      mostOnlineList,
      mostIdleList,
      mostDndList,
      topStreamers,
      topCameraUsers,
      longestSessions,
      topGamers,
      topSpotifyListeners,
      topInviters,
      topCmdUsers,
      topStreaks,
      topActiveDays,
      topSoloVc,
      topMuted,
      topReactors,
    ] = await Promise.all([
      topBy("messagesSent", false),
      topBy("totalVoiceSeconds"),
      topBy("onlineSeconds"),
      topBy("idleSeconds"),
      topBy("dndSeconds"),
      topBy("streamingSeconds"),
      topBy("cameraSeconds"),
      topBy("longestVcSessionSeconds"),
      topBy("topGameSeconds"),
      topBy("spotifySeconds"),
      topBy("invitesCount"),
      topBy("commandsUsed"),
      topBy("longestStreakDays"),
      topBy("activeDaysCount"),
      topBy("soloVcSeconds"),
      topBy("mutedSeconds"),
      topBy("reactionsAdded"),
    ])

    const formatHrs = (sec: number) => (sec / 3600).toFixed(1)

    const formatTopList = (list: any[], formatFn: (item: any) => string) => {
      return list.length > 0
        ? list
            .map(
              (item, i) => `${i === 0 ? "👑" : `${i + 1}.`} ${formatFn(item)}`
            )
            .join("\n")
        : "None"
    }

    const serverPage1 = new EmbedBuilder()
      .setTitle(`🎉 ${guild.name}'s ${year} Server Wrapped 🎉`)
      .setThumbnail(
        guild.iconURL() || this.client.user?.displayAvatarURL() || ""
      )
      .setColor(0x5865f2)
      .setDescription(
        `Here is a comprehensive look back at server activity for **${guild.name}** in **${year}**!`
      )
      .addFields(
        {
          name: "📊 Server Summary Totals",
          value:
            `💬 **Messages:** ${msgCount.toLocaleString()} (✏️ ${msgEdited.toLocaleString()} edited | 🗑️ ${msgDeleted.toLocaleString()} deleted)\n` +
            `📝 **Words / Chars:** ${totalWords.toLocaleString()} words • ${totalChars.toLocaleString()} chars\n` +
            `🎙️ **Voice:** ${vcHours.toLocaleString()} hrs (${vcJoins.toLocaleString()} joins | 📺 ${streamHours}h stream | 🎥 ${cameraHours}h cam | 🧍 ${soloVcHours}h solo | 🔇 ${mutedHours}h muted)\n` +
            `🎵 **Spotify:** ${spotifyHours.toLocaleString()} hrs • 🔥 **Reactions:** ${reactionCount.toLocaleString()} • ⚡ **Commands:** ${cmdCount.toLocaleString()}\n` +
            `📷 **Media & Links:** ${mediaTotal.toLocaleString()} files • ${stickersTotal.toLocaleString()} stickers • ${gifsTotal.toLocaleString()} GIFs • ${linksTotal.toLocaleString()} links\n` +
            `🛡️ **Moderation:** ${modActions.toLocaleString()} actions • ${clearedMsgs.toLocaleString()} messages cleared`,
          inline: false,
        },
        {
          name: "👑 Top 5 Chatters",
          value: formatTopList(
            topChatters,
            (m) => `<@${m.userId}> - ${m.messagesSent.toLocaleString()} msgs`
          ),
          inline: true,
        },
        {
          name: "🎙️ Top 5 Voice Legends",
          value: formatTopList(
            topVcMembers,
            (m) => `<@${m.userId}> - ${formatHrs(m.totalVoiceSeconds)} hrs`
          ),
          inline: true,
        },
        { name: "\u200B", value: "\u200B", inline: false },
        {
          name: "📺 Top 5 Streamers",
          value: formatTopList(
            topStreamers,
            (m) => `<@${m.userId}> - ${formatHrs(m.streamingSeconds)} hrs`
          ),
          inline: true,
        },
        {
          name: "🎥 Top 5 Camera Users",
          value: formatTopList(
            topCameraUsers,
            (m) => `<@${m.userId}> - ${formatHrs(m.cameraSeconds)} hrs`
          ),
          inline: true,
        },
        { name: "\u200B", value: "\u200B", inline: false },
        {
          name: "⏱️ Top 5 Longest VC",
          value: formatTopList(
            longestSessions,
            (m) =>
              `<@${m.userId}> - ${formatHrs(m.longestVcSessionSeconds)} hrs`
          ),
          inline: true,
        },
        {
          name: "🔥 Top 5 Longest Streaks",
          value: formatTopList(
            topStreaks,
            (m) => `<@${m.userId}> - ${m.longestStreakDays} days`
          ),
          inline: true,
        },
        { name: "\u200B", value: "\u200B", inline: false },
        {
          name: "📅 Top 5 Most Active Days",
          value: formatTopList(
            topActiveDays,
            (m) => `<@${m.userId}> - ${m.activeDaysCount} days`
          ),
          inline: true,
        },
        {
          name: "💖 Top 5 Reactors",
          value: formatTopList(
            topReactors,
            (m) =>
              `<@${m.userId}> - ${m.reactionsAdded.toLocaleString()} reactions`
          ),
          inline: true,
        }
      )
      .setFooter({
        text: `Lynx Wrapped • ${year} • Page 1 of 2 • Requested by ${interaction.user.username}`,
        iconURL: interaction.user.displayAvatarURL(),
      })
      .setTimestamp()

    const serverPage2 = new EmbedBuilder()
      .setTitle(`🎉 ${guild.name}'s ${year} Server Wrapped (Page 2) 🎉`)
      .setThumbnail(
        guild.iconURL() || this.client.user?.displayAvatarURL() || ""
      )
      .setColor(0x57f287)
      .setDescription(
        `Gaming, Spotify, Presence & Community Leaderboards for **${guild.name}** in **${year}**!`
      )
      .addFields(
        {
          name: "🎮 Top 5 Gamers",
          value: formatTopList(
            topGamers,
            (m) =>
              `<@${m.userId}> - ${m.topGameName} (${formatHrs(m.topGameSeconds)} hrs)`
          ),
          inline: true,
        },
        {
          name: "🎵 Top 5 Spotify Listeners",
          value: formatTopList(
            topSpotifyListeners,
            (m) => `<@${m.userId}> - ${formatHrs(m.spotifySeconds)} hrs`
          ),
          inline: true,
        },
        { name: "\u200B", value: "\u200B", inline: false },
        {
          name: "🟢 Top 5 Most Online",
          value: formatTopList(
            mostOnlineList,
            (m) => `<@${m.userId}> - ${formatHrs(m.onlineSeconds)} hrs`
          ),
          inline: true,
        },
        {
          name: "🌙 Top 5 Most Idle",
          value: formatTopList(
            mostIdleList,
            (m) => `<@${m.userId}> - ${formatHrs(m.idleSeconds)} hrs`
          ),
          inline: true,
        },
        { name: "\u200B", value: "\u200B", inline: false },
        {
          name: "🔴 Top 5 Most DND",
          value: formatTopList(
            mostDndList,
            (m) => `<@${m.userId}> - ${formatHrs(m.dndSeconds)} hrs`
          ),
          inline: true,
        },
        {
          name: "⚡ Top 5 Command Users",
          value: formatTopList(
            topCmdUsers,
            (m) => `<@${m.userId}> - ${m.commandsUsed} cmds`
          ),
          inline: true,
        },
        { name: "\u200B", value: "\u200B", inline: false },
        {
          name: "📩 Top 5 Inviters",
          value: formatTopList(
            topInviters,
            (m) => `<@${m.userId}> - ${m.invitesCount} invites`
          ),
          inline: true,
        },
        {
          name: "🧍 Top 5 Solo VC",
          value: formatTopList(
            topSoloVc,
            (m) => `<@${m.userId}> - ${formatHrs(m.soloVcSeconds)} hrs`
          ),
          inline: true,
        },
        { name: "\u200B", value: "\u200B", inline: false },
        {
          name: "🔇 Top 5 Most Muted in VC",
          value: formatTopList(
            topMuted,
            (m) => `<@${m.userId}> - ${formatHrs(m.mutedSeconds)} hrs`
          ),
          inline: true,
        }
      )
      .setFooter({
        text: `Lynx Wrapped • ${year} • Page 2 of 2 • Requested by ${interaction.user.username}`,
        iconURL: interaction.user.displayAvatarURL(),
      })
      .setTimestamp()

    const serverPages = [serverPage1, serverPage2]
    let serverPageIdx = 0

    const getServerRow = (idx: number) =>
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId("server_wrapped_prev")
          .setLabel("⬅️ Prev")
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(idx === 0),
        new ButtonBuilder()
          .setCustomId("server_wrapped_next")
          .setLabel("Next ➡️")
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(idx === serverPages.length - 1),
        new ButtonBuilder()
          .setCustomId("view_personal_wrapped_btn")
          .setLabel("✨ View My Personal Wrapped")
          .setStyle(ButtonStyle.Primary)
      )

    await interaction.reply({
      embeds: [serverPages[serverPageIdx]!],
      components: [getServerRow(serverPageIdx)],
    })
    const reply = await interaction.fetchReply()

    const collector = reply.createMessageComponentCollector({
      componentType: ComponentType.Button,
      time: 120000,
    })

    collector.on("collect", async (i) => {
      if (i.customId === "server_wrapped_prev" && serverPageIdx > 0) {
        serverPageIdx--
        await i.update({
          embeds: [serverPages[serverPageIdx]!],
          components: [getServerRow(serverPageIdx)],
        })
        return
      }
      if (
        i.customId === "server_wrapped_next" &&
        serverPageIdx < serverPages.length - 1
      ) {
        serverPageIdx++
        await i.update({
          embeds: [serverPages[serverPageIdx]!],
          components: [getServerRow(serverPageIdx)],
        })
        return
      }
      if (i.customId === "view_personal_wrapped_btn") {
        const userStats =
          await this.client.prisma.orm.public.LynxUserYearlyStats.where({
            guildId: interaction.guildId!,
            userId: i.user.id,
            year,
          }).first()

        if (!userStats) {
          await i.reply({
            content: `No activity stats recorded for you in **${year}** yet. Start chatting!`,
            flags: MessageFlags.Ephemeral,
          })
          return
        }

        const userSlides = await this.buildPersonalSlides(
          interaction,
          i.user,
          year,
          userStats
        )
        let slideIndex = 0

        const getUserRow = (idx: number) =>
          new ActionRowBuilder<ButtonBuilder>().addComponents(
            new ButtonBuilder()
              .setCustomId("user_prev")
              .setLabel("⬅️ Previous")
              .setStyle(ButtonStyle.Secondary)
              .setDisabled(idx === 0),
            new ButtonBuilder()
              .setCustomId("user_page")
              .setLabel(`Page ${idx + 1}/${userSlides.length}`)
              .setStyle(ButtonStyle.Primary)
              .setDisabled(true),
            new ButtonBuilder()
              .setCustomId("user_next")
              .setLabel("Next ➡️")
              .setStyle(ButtonStyle.Secondary)
              .setDisabled(idx === userSlides.length - 1)
          )

        await i.reply({
          embeds: [userSlides[slideIndex]!],
          components: [getUserRow(slideIndex)],
          flags: MessageFlags.Ephemeral,
        })
        const subReply = await i.fetchReply()

        const subCollector = subReply.createMessageComponentCollector({
          componentType: ComponentType.Button,
          time: 120000,
        })

        subCollector.on("collect", async (subI) => {
          if (subI.customId === "user_prev" && slideIndex > 0) slideIndex--
          else if (
            subI.customId === "user_next" &&
            slideIndex < userSlides.length - 1
          )
            slideIndex++

          await subI.update({
            embeds: [userSlides[slideIndex]!],
            components: [getUserRow(slideIndex)],
          })
        })
      }
    })
  }

  private async showPersonalWrapped(
    interaction: ChatInputCommandInteraction,
    targetUser: any,
    year: number
  ) {
    const stats = await this.client.prisma.orm.public.LynxUserYearlyStats.where(
      {
        guildId: interaction.guildId!,
        userId: targetUser.id,
        year,
      }
    ).first()

    if (!stats) {
      await interaction.reply({
        content: `No activity stats recorded for ${targetUser.username} in **${year}** yet. Start chatting and hanging out in VC!`,
        flags: MessageFlags.Ephemeral,
      })
      return
    }

    const slides = await this.buildPersonalSlides(
      interaction,
      targetUser,
      year,
      stats
    )
    let currentSlide = 0

    const getRow = (index: number) => {
      return new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId("wrapped_prev")
          .setLabel("⬅️ Previous")
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(index === 0),
        new ButtonBuilder()
          .setCustomId("wrapped_page")
          .setLabel(`Page ${index + 1}/${slides.length}`)
          .setStyle(ButtonStyle.Primary)
          .setDisabled(true),
        new ButtonBuilder()
          .setCustomId("wrapped_next")
          .setLabel("Next ➡️")
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(index === slides.length - 1)
      )
    }

    await interaction.reply({
      embeds: [slides[currentSlide]!],
      components: [getRow(currentSlide)],
    })
    const reply = await interaction.fetchReply()

    const collector = reply.createMessageComponentCollector({
      componentType: ComponentType.Button,
      time: 120000,
    })

    collector.on("collect", async (i) => {
      if (i.user.id !== interaction.user.id) {
        await i.reply({
          content: "Run `/wrapped` yourself to see your own Wrapped slides!",
          flags: MessageFlags.Ephemeral,
        })
        return
      }

      if (i.customId === "wrapped_prev" && currentSlide > 0) {
        currentSlide--
      } else if (
        i.customId === "wrapped_next" &&
        currentSlide < slides.length - 1
      ) {
        currentSlide++
      }

      await i.update({
        embeds: [slides[currentSlide]!],
        components: [getRow(currentSlide)],
      })
    })

    collector.on("end", async () => {
      const disabledRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId("wrapped_prev")
          .setLabel("⬅️ Previous")
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(true),
        new ButtonBuilder()
          .setCustomId("wrapped_page")
          .setLabel(`Page ${currentSlide + 1}/${slides.length}`)
          .setStyle(ButtonStyle.Primary)
          .setDisabled(true),
        new ButtonBuilder()
          .setCustomId("wrapped_next")
          .setLabel("Next ➡️")
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(true)
      )
      await interaction
        .editReply({ components: [disabledRow] })
        .catch(() => null)
    })
  }

  private async buildPersonalSlides(
    interaction: ChatInputCommandInteraction,
    targetUser: any,
    year: number,
    stats: any
  ): Promise<EmbedBuilder[]> {
    const guildName = interaction.guild?.name || "Server"
    const userAvatar = targetUser.displayAvatarURL()

    // Calculate Badge
    let badge = "🌟 Server Explorer"
    if (stats.totalVoiceSeconds > 180000) badge = "🎙️ VC Mastermind"
    else if (stats.messagesSent > 1000) badge = "💬 Chat Legend"
    else if (stats.commandsUsed > 200) badge = "⚡ Command Wizard"
    else if (stats.reactionsAdded > 300) badge = "🔥 Emoji Enthusiast"

    // Format helpers
    const formatHours = (seconds: number) => {
      const hrs = (seconds / 3600).toFixed(1)
      return `${hrs} hrs (${Math.floor(seconds / 60)} mins)`
    }

    const days = [
      "Sunday",
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
    ]
    const peakDayStr =
      stats.peakDayOfWeek !== null && stats.peakDayOfWeek !== undefined
        ? (days[stats.peakDayOfWeek] ?? "N/A")
        : "N/A"
    const peakHourStr =
      stats.peakHourOfDay !== null && stats.peakHourOfDay !== undefined
        ? `${stats.peakHourOfDay}:00 - ${stats.peakHourOfDay + 1}:00`
        : "N/A"

    // Top VC Companion
    let companionMention = "None"
    if (stats.topVcCompanionUserId) {
      companionMention = `<@${stats.topVcCompanionUserId}>`
    }

    // Top Channel
    let topChannelMention = "None"
    if (stats.mostActiveChannelId) {
      topChannelMention = `<#${stats.mostActiveChannelId}>`
    }

    // Top Voice Channel
    let topVcChannelMention = "None"
    if (stats.topVoiceChannelId) {
      topVcChannelMention = `<#${stats.topVoiceChannelId}>`
    }

    const formatTopMap = (
      raw: unknown,
      limit = 5,
      valueFormatter: (val: number) => string = (v) => `${v}`
    ) => {
      if (!raw || typeof raw !== "object") return "None"
      const sorted = Object.entries(raw as Record<string, number>)
        .sort((a, b) => b[1] - a[1])
        .slice(0, limit)
      return sorted.length > 0
        ? sorted.map(([k, v]) => `${k} (${valueFormatter(v)})`).join(", ")
        : "None"
    }

    const topEmojisStr = formatTopMap(stats.topEmojis)
    const topReactionEmojisStr = formatTopMap(stats.topReactionEmojis)
    const topReactionEmojisReceivedStr = formatTopMap(
      stats.topReactionEmojisReceived
    )

    // Top Commands
    const topCmdsList =
      await this.client.prisma.orm.public.LynxCommandUsage.where({
        guildId: interaction.guildId!,
        userId: targetUser.id,
        year,
      })
        .orderBy((c) => c.count.desc())
        .limit(5)
        .all()
    const topCmdsStr =
      topCmdsList.length > 0
        ? topCmdsList
            .map((c) => `\`/${c.commandName}\` (${c.count})`)
            .join(", ")
        : "None"

    const totalPages = 6
    const avgWordsPerMsg =
      stats.messagesSent > 0
        ? (Number(stats.totalWordCount) / stats.messagesSent).toFixed(1)
        : "0"

    // Slide 1: Overview & Streaks
    const slide1 = new EmbedBuilder()
      .setTitle(`✨ ${targetUser.username}'s ${year} Wrapped in ${guildName}`)
      .setThumbnail(userAvatar)
      .setColor(0x5865f2)
      .setDescription(`### Your ${year} Title: **${badge}**`)
      .addFields(
        {
          name: "💬 Messages Sent",
          value: stats.messagesSent.toLocaleString(),
          inline: true,
        },
        {
          name: "🎙️ Time in VC",
          value: formatHours(stats.totalVoiceSeconds),
          inline: true,
        },
        {
          name: "📅 Active Days",
          value: `${(stats.activeDaysCount ?? 0).toLocaleString()} days`,
          inline: true,
        },
        {
          name: "🔥 Longest Streak",
          value: `${(stats.longestStreakDays ?? 0).toLocaleString()} days (Current: ${stats.activeStreakDays ?? 0})`,
          inline: true,
        },
        {
          name: "📷 Files Uploaded",
          value: (stats.attachmentsSent + stats.mediaCount).toLocaleString(),
          inline: true,
        },
        {
          name: "⚡ Commands Run",
          value: stats.commandsUsed.toLocaleString(),
          inline: true,
        },
        {
          name: "💖 Reactions Given",
          value: stats.reactionsAdded.toLocaleString(),
          inline: true,
        }
      )
      .setFooter({
        text: `Page 1 of ${totalPages} • Wrapped Overview • Requested by ${interaction.user.username}`,
        iconURL: interaction.user.displayAvatarURL(),
      })
      .setTimestamp()

    // Slide 2: Voice & Video
    const slide2 = new EmbedBuilder()
      .setTitle(`🎙️ Voice Channel & Video Stats - ${year}`)
      .setThumbnail(userAvatar)
      .setColor(0x57f287)
      .addFields(
        {
          name: "🔊 Total Voice Time",
          value: formatHours(stats.totalVoiceSeconds),
          inline: true,
        },
        {
          name: "🚪 VC Sessions Joined",
          value: (stats.vcJoinsCount ?? 0).toLocaleString(),
          inline: true,
        },
        {
          name: "⏱️ Longest VC Session",
          value: formatHours(stats.longestVcSessionSeconds),
          inline: true,
        },
        {
          name: "🧍 Solo VC Time",
          value: formatHours(stats.soloVcSeconds ?? 0),
          inline: true,
        },
        {
          name: "📺 Screen Share Time",
          value: formatHours(stats.streamingSeconds),
          inline: true,
        },
        {
          name: "🎥 Camera Video Time",
          value: formatHours(stats.cameraSeconds),
          inline: true,
        },
        {
          name: "🔇 Muted Time",
          value: formatHours(stats.mutedSeconds),
          inline: true,
        },
        {
          name: "🔕 Deafened Time",
          value: formatHours(stats.deafenedSeconds),
          inline: true,
        },
        {
          name: "📍 Favorite Voice Channel",
          value: topVcChannelMention,
          inline: true,
        },
        { name: "👥 Top VC Companion", value: companionMention, inline: true }
      )
      .setFooter({
        text: `Page 2 of ${totalPages} • Voice & Video • Requested by ${interaction.user.username}`,
        iconURL: interaction.user.displayAvatarURL(),
      })
      .setTimestamp()

    // Slide 3: Chat, Media & Habits
    const slide3 = new EmbedBuilder()
      .setTitle(`💬 Chat, Media & Habits - ${year}`)
      .setThumbnail(userAvatar)
      .setColor(0xfee75c)
      .addFields(
        {
          name: "💬 Message Activity",
          value:
            `✉️ **Sent:** ${stats.messagesSent.toLocaleString()} (Avg ${avgWordsPerMsg} words/msg)\n` +
            `✏️ **Edited:** ${stats.messagesEdited.toLocaleString()} • 🗑️ **Deleted:** ${stats.messagesDeleted.toLocaleString()}\n` +
            `📝 **Words:** ${BigInt(stats.totalWordCount).toLocaleString()} • 🔤 **Chars:** ${BigInt(stats.totalCharCount).toLocaleString()}`,
          inline: false,
        },
        {
          name: "🎨 Media & Sharing",
          value:
            `📎 **Attachments:** ${stats.attachmentsSent.toLocaleString()} • 🖼️ **Media:** ${stats.mediaCount.toLocaleString()}\n` +
            `🏷️ **Stickers:** ${(stats.stickersSent ?? 0).toLocaleString()} • 🎞️ **GIFs:** ${(stats.gifsSent ?? 0).toLocaleString()} • 🔗 **Links:** ${(stats.linksShared ?? 0).toLocaleString()}`,
          inline: false,
        },
        { name: "📌 Top Channel", value: topChannelMention, inline: true },
        { name: "📅 Peak Day", value: peakDayStr, inline: true },
        { name: "⏰ Peak Hour", value: peakHourStr, inline: true }
      )
      .setFooter({
        text: `Page 3 of ${totalPages} • Chat, Media & Habits • Requested by ${interaction.user.username}`,
        iconURL: interaction.user.displayAvatarURL(),
      })
      .setTimestamp()

    // Slide 4: Reactions, Mentions & Emojis
    const slide4 = new EmbedBuilder()
      .setTitle(`🔥 Reactions, Mentions & Emojis - ${year}`)
      .setThumbnail(userAvatar)
      .setColor(0xeb459e)
      .addFields(
        {
          name: "💖 Reactions Given",
          value: stats.reactionsAdded.toLocaleString(),
          inline: true,
        },
        {
          name: "🌟 Reactions Received",
          value: stats.reactionsReceived.toLocaleString(),
          inline: true,
        },
        {
          name: "📣 Mentions Sent",
          value: stats.mentionsSent.toLocaleString(),
          inline: true,
        },
        {
          name: "📥 Mentions Received",
          value: stats.mentionsReceived.toLocaleString(),
          inline: true,
        },
        {
          name: "🎭 Top Reaction Emojis (Given)",
          value: topReactionEmojisStr,
          inline: false,
        },
        {
          name: "🏆 Top Reaction Emojis (Received)",
          value: topReactionEmojisReceivedStr,
          inline: false,
        },
        { name: "😍 Top 5 Chat Emojis", value: topEmojisStr, inline: false }
      )
      .setFooter({
        text: `Page 4 of ${totalPages} • Reactions & Emojis • Requested by ${interaction.user.username}`,
        iconURL: interaction.user.displayAvatarURL(),
      })
      .setTimestamp()

    // Slide 5: Commands, Presence & Community
    const slide5 = new EmbedBuilder()
      .setTitle(`⚡ Commands, Status & Community - ${year}`)
      .setThumbnail(userAvatar)
      .setColor(0x3498db)
      .addFields(
        {
          name: "⚡ Commands Run",
          value: stats.commandsUsed.toLocaleString(),
          inline: true,
        },
        {
          name: "📩 Invites Sent",
          value: stats.invitesCount.toLocaleString(),
          inline: true,
        },
        {
          name: "🛡️ Mod Actions",
          value: `${stats.moderationActionsCount} actions (${stats.messagesClearedCount} clears)`,
          inline: true,
        },
        { name: "🏆 Top 5 Commands", value: topCmdsStr, inline: false },
        {
          name: "🟢 Online Time",
          value: formatHours(stats.onlineSeconds),
          inline: true,
        },
        {
          name: "🌙 Idle Time",
          value: formatHours(stats.idleSeconds),
          inline: true,
        },
        {
          name: "🔴 DND Time",
          value: formatHours(stats.dndSeconds),
          inline: true,
        },
        {
          name: "🚀 Server Booster",
          value: stats.isBooster
            ? `✨ Active (${formatHours(stats.boostingSeconds)})`
            : "Not boosting",
          inline: true,
        }
      )
      .setFooter({
        text: `Page 5 of ${totalPages} • Commands & Community • Requested by ${interaction.user.username}`,
        iconURL: interaction.user.displayAvatarURL(),
      })
      .setTimestamp()

    // Slide 6: Gaming, Spotify & Status Quotes
    const topGamesListStr = formatTopMap(stats.gameActivity, 5, (sec) =>
      formatHours(sec)
    )
    const topTracksListStr = formatTopMap(
      stats.spotifyTracks,
      5,
      (cnt) => `${cnt}x`
    )
    const topArtistsListStr = formatTopMap(
      stats.spotifyArtists,
      5,
      (cnt) => `${cnt}x`
    )

    let customQuoteStr = "None"
    if (
      stats.customStatusQuotes &&
      typeof stats.customStatusQuotes === "object"
    ) {
      const sortedQuotes = Object.entries(
        stats.customStatusQuotes as Record<string, number>
      )
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
      if (sortedQuotes.length > 0) {
        customQuoteStr = sortedQuotes
          .map(([q, cnt]) => `"${q}" (${cnt})`)
          .join(", ")
      }
    }

    const slide6 = new EmbedBuilder()
      .setTitle(`🎮 Gaming, Spotify & Status Quotes - ${year}`)
      .setThumbnail(userAvatar)
      .setColor(0x9b59b6)
      .addFields(
        { name: "🎮 Top Games Played", value: topGamesListStr, inline: false },
        {
          name: "🎵 Spotify Time",
          value: formatHours(stats.spotifySeconds),
          inline: true,
        },
        {
          name: "🎧 Top Spotify Tracks",
          value: topTracksListStr,
          inline: false,
        },
        {
          name: "🎙️ Top Spotify Artists",
          value: topArtistsListStr,
          inline: false,
        },
        { name: "💭 Top 5 Status Quotes", value: customQuoteStr, inline: false }
      )
      .setFooter({
        text: `Page 6 of ${totalPages} • Gaming & Spotify • Requested by ${interaction.user.username}`,
        iconURL: interaction.user.displayAvatarURL(),
      })
      .setTimestamp()

    return [slide1, slide2, slide3, slide4, slide5, slide6]
  }
}
