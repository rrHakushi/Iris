import {
  ActionRowBuilder,
  ComponentType,
  ChatInputCommandInteraction,
  EmbedBuilder,
  MessageFlags,
  StringSelectMenuBuilder,
} from "discord.js";
import { SubCommand } from "../../structures/SubCommand";
import { client } from "../../index";
import {
  fetchElysiaJson,
  getWebBaseUrl,
  isValidHttpUrl,
  resolveEleuthiaTarget,
} from "../../utils/eleuthia";

interface CombinedOverview {
  totalTitles: number;
  completedTitles: number;
  totalTimeMinutes: number;
  daysConsumed: number;
  daysPlanned: number;
  meanScore: number;
  standardDeviation: number;
  scoredCount: number;
}

interface MediaBreakdownItem {
  mediaType: string;
  totalCount?: number;
  count?: number;
  completedCount?: number;
  meanScore?: number;
  totalTimeMinutes?: number;
  daysConsumed?: number;
}

interface CombinedStatsResponse {
  success?: boolean;
  data?: {
    overview?: CombinedOverview;
    mediaBreakdown?: MediaBreakdownItem[];
  };
}

interface MediaStatsResponse {
  success?: boolean;
  data?: {
    overview?: Record<string, unknown>;
    statusDistribution?: Array<{ status?: string; name?: string; count?: number }>;
    topGenres?: Array<{ genre?: string; name?: string; count?: number }>;
  };
  stats?: {
    overview?: Record<string, unknown>;
    statusDistribution?: Array<{ status?: string; name?: string; count?: number }>;
    topGenres?: Array<{ genre?: string; name?: string; count?: number }>;
  };
}

const MEDIA_ENDPOINTS: Record<string, { label: string; endpoint: string }> = {
  anime: { label: "Anime", endpoint: "anime" },
  manga: { label: "Manga", endpoint: "manga" },
  movie: { label: "Movies", endpoint: "movies" },
  tv: { label: "TV Series", endpoint: "tv" },
  game: { label: "Games", endpoint: "games" },
  book: { label: "Books", endpoint: "books" },
  music: { label: "Music", endpoint: "music" },
  other: { label: "Other", endpoint: "other" },
};

export default class EleuthiaStatsSubCommand extends SubCommand {
  constructor() {
    super(client, {
      name: "eleuthia.stats",
      enabled: true,
      docs: `### Summary
View a user's Eleuthia media statistics (Overview + per-media tabs).

### Usage
\`/eleuthia stats [user]\``,
    });
  }

  public async slashCommandExecute(
    interaction: ChatInputCommandInteraction,
  ): Promise<void> {
    const target = await resolveEleuthiaTarget(interaction);
    if (!target) return;

    await interaction.deferReply();

    const combined = await fetchElysiaJson<CombinedStatsResponse>(
      `/borealis/lists/stats?userId=${encodeURIComponent(target.eleuthiaUserId)}`,
    );

    const webBase = getWebBaseUrl();
    const statsUrl = webBase
      ? `${webBase}/eleuthia/users/${target.eleuthiaUserId}?tab=stats`
      : null;

    if (!combined?.data?.overview) {
      const errorEmbed = new EmbedBuilder()
        .setColor("Red")
        .setTitle("Stats Unavailable")
        .setDescription("Could not reach the Eleuthia API to load statistics.")
        .setTimestamp()
        .setFooter({
          text: `Requested by ${interaction.user.username}`,
          iconURL: interaction.user.displayAvatarURL(),
        });
      await interaction.editReply({ embeds: [errorEmbed] });
      return;
    }

    const overview = combined.data.overview;
    if (overview.totalTitles === 0) {
      const emptyEmbed = new EmbedBuilder()
        .setColor(0x5865f2)
        .setTitle(`${target.username}'s Eleuthia Stats`)
        .setDescription("No media statistics recorded yet.")
        .setTimestamp()
        .setFooter({
          text: `Eleuthia Stats • Requested by ${interaction.user.username}`,
          iconURL: interaction.user.displayAvatarURL(),
        });

      await interaction.editReply({ embeds: [emptyEmbed] });
      return;
    }

    const breakdown = (combined.data.mediaBreakdown || []).filter(
      (item) => (item.totalCount ?? item.count ?? 0) > 0,
    );

    const tabKeys = [
      "ALL",
      ...breakdown
        .map((b) => b.mediaType.toLowerCase())
        .filter((k) => MEDIA_ENDPOINTS[k]),
    ];

    const mediaCache = new Map<string, MediaStatsResponse["data"]>();
    let selectedTab = "ALL";

    const buildOverviewEmbed = () => {
      const hoursConsumed = Math.round((overview.totalTimeMinutes / 60) * 10) / 10;
      const ratedPct =
        overview.totalTitles > 0
          ? Math.round((overview.scoredCount / overview.totalTitles) * 100)
          : 0;

      const embed = new EmbedBuilder()
        .setColor(0x5865f2)
        .setTitle(`${target.username}'s Eleuthia Stats — Overview`)
        .addFields(
          {
            name: "Total Titles",
            value: `${overview.totalTitles.toLocaleString()} (${overview.completedTitles.toLocaleString()} completed)`,
            inline: true,
          },
          {
            name: "Time Spent",
            value: `${overview.daysConsumed}d (${hoursConsumed.toLocaleString()}h)`,
            inline: true,
          },
          {
            name: "Time Planned",
            value: `${overview.daysPlanned}d`,
            inline: true,
          },
          {
            name: "Mean Score",
            value:
              overview.meanScore > 0
                ? `${overview.meanScore.toFixed(1)}/10`
                : "N/A",
            inline: true,
          },
          {
            name: "Std Deviation",
            value:
              overview.standardDeviation > 0
                ? `±${overview.standardDeviation.toFixed(2)}`
                : "N/A",
            inline: true,
          },
          {
            name: "Rated Coverage",
            value: `${ratedPct}% (${overview.scoredCount.toLocaleString()} scored)`,
            inline: true,
          },
        )
        .setTimestamp()
        .setFooter({
          text: `Tab: All Media • Eleuthia Stats • Requested by ${interaction.user.username}`,
          iconURL: interaction.user.displayAvatarURL(),
        });

      if (statsUrl && isValidHttpUrl(statsUrl)) {
        embed.setURL(statsUrl);
      }

      if (breakdown.length > 0) {
        const lines = breakdown.map((item) => {
          const label =
            MEDIA_ENDPOINTS[item.mediaType.toLowerCase()]?.label ||
            item.mediaType.toUpperCase();
          const count = item.totalCount ?? item.count ?? 0;
          const completed = item.completedCount ?? 0;
          const scorePart =
            item.meanScore && item.meanScore > 0
              ? ` • Avg ${item.meanScore.toFixed(1)}/10`
              : "";
          return `**${label}**: ${count.toLocaleString()} titles (${completed.toLocaleString()} completed${scorePart})`;
        });
        embed.addFields({
          name: "Cross-Media Breakdown",
          value: lines.join("\n"),
          inline: false,
        });
      }

      return embed;
    };

    const buildMediaEmbed = async (tabKey: string) => {
      const meta = MEDIA_ENDPOINTS[tabKey];
      if (!meta) return buildOverviewEmbed();

      let mediaData = mediaCache.get(tabKey);
      if (!mediaData) {
        const res = await fetchElysiaJson<MediaStatsResponse>(
          `/borealis/lists/${meta.endpoint}/stats?userId=${encodeURIComponent(target.eleuthiaUserId)}`,
        );
        mediaData = res?.data || res?.stats;
        if (mediaData) {
          mediaCache.set(tabKey, mediaData);
        }
      }

      if (!mediaData?.overview) {
        return new EmbedBuilder()
          .setColor("Red")
          .setTitle(`${target.username}'s ${meta.label} Stats`)
          .setDescription(`Could not load ${meta.label} statistics.`)
          .setTimestamp()
          .setFooter({
            text: `Tab: ${meta.label} • Eleuthia Stats • Requested by ${interaction.user.username}`,
            iconURL: interaction.user.displayAvatarURL(),
          });
      }

      const ov = mediaData.overview;
      const total = Number(ov.totalCount ?? 0);
      const meanScore = Number(ov.meanScore ?? 0);
      const stdDev = Number(ov.standardDeviation ?? 0);
      const timeMins = Number(ov.totalTimeMinutes ?? 0);
      const days = Number(ov.daysWatched ?? ov.daysConsumed ?? (timeMins / 1440)).toFixed(1);
      const units = Number(
        ov.episodesWatched ??
          ov.chaptersRead ??
          ov.pagesRead ??
          ov.totalUnits ??
          0,
      );

      const embed = new EmbedBuilder()
        .setColor(0x5865f2)
        .setTitle(`${target.username}'s ${meta.label} Stats`)
        .addFields(
          { name: "Total Titles", value: total.toLocaleString(), inline: true },
          {
            name: "Mean Score",
            value: meanScore > 0 ? `${meanScore.toFixed(1)}/10` : "N/A",
            inline: true,
          },
          {
            name: "Std Deviation",
            value: stdDev > 0 ? `±${stdDev.toFixed(2)}` : "N/A",
            inline: true,
          },
          {
            name: "Time Spent",
            value:
              timeMins > 0
                ? `${days}d (${Math.round(timeMins / 60).toLocaleString()}h)`
                : `${days}d`,
            inline: true,
          },
        )
        .setTimestamp()
        .setFooter({
          text: `Tab: ${meta.label} • Eleuthia Stats • Requested by ${interaction.user.username}`,
          iconURL: interaction.user.displayAvatarURL(),
        });

      if (units > 0) {
        embed.addFields({
          name: "Units Consumed",
          value: units.toLocaleString(),
          inline: true,
        });
      }

      if (statsUrl && isValidHttpUrl(statsUrl)) {
        embed.setURL(statsUrl);
      }

      const statuses = (mediaData.statusDistribution || [])
        .filter((s) => (s.count ?? 0) > 0)
        .map((s) => `**${s.status || s.name}**: ${s.count}`)
        .join(" • ");
      if (statuses) {
        embed.addFields({
          name: "Status Breakdown",
          value: statuses,
          inline: false,
        });
      }

      const genres = (mediaData.topGenres || [])
        .slice(0, 6)
        .map((g) => `${g.genre || g.name} (${g.count ?? 0})`)
        .join(", ");
      if (genres) {
        embed.addFields({
          name: "Top Genres",
          value: genres,
          inline: false,
        });
      }

      return embed;
    };

    const buildMenu = (activeKey: string, disabled = false) =>
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId("eleuthia_stats_tab")
          .setPlaceholder("Select stats category")
          .setDisabled(disabled)
          .addOptions(
            tabKeys.slice(0, 25).map((key) => ({
              label:
                key === "ALL"
                  ? "All Media (Overview)"
                  : MEDIA_ENDPOINTS[key]?.label || key.toUpperCase(),
              value: key,
              default: key === activeKey,
            })),
          ),
      );

    await interaction.editReply({
      embeds: [buildOverviewEmbed()],
      components: tabKeys.length > 1 ? [buildMenu(selectedTab)] : [],
    });

    if (tabKeys.length <= 1) return;

    const reply = await interaction.fetchReply();
    const collector = reply.createMessageComponentCollector({
      componentType: ComponentType.StringSelect,
      time: 120000,
    });

    collector.on("collect", async (i) => {
      if (i.user.id !== interaction.user.id) {
        await i.reply({
          content: "Run `/eleuthia stats` yourself to switch tabs!",
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      selectedTab = i.values[0] || selectedTab;
      const nextEmbed =
        selectedTab === "ALL"
          ? buildOverviewEmbed()
          : await buildMediaEmbed(selectedTab);

      await i.update({
        embeds: [nextEmbed],
        components: [buildMenu(selectedTab)],
      });
    });

    collector.on("end", async () => {
      await interaction
        .editReply({ components: [buildMenu(selectedTab, true)] })
        .catch(() => null);
    });
  }
}
