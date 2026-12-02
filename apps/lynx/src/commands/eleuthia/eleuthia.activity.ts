import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChatInputCommandInteraction,
  ComponentType,
  EmbedBuilder,
  MessageFlags,
} from "discord.js";
import { SubCommand } from "../../structures/SubCommand";
import { client } from "../../index";
import {
  fetchElysiaJson,
  getWebBaseUrl,
  isValidHttpUrl,
  resolveEleuthiaTarget,
  truncateText,
} from "../../utils/eleuthia";

interface ActivityEntry {
  id: string;
  type: string;
  mediaType?: string | null;
  title?: string | null;
  status?: string | null;
  progress?: number | null;
  score?: number | null;
  content?: string | null;
  createdAt: string;
}

interface ActivityResponse {
  success?: boolean;
  activities?: ActivityEntry[];
  pagination?: {
    total?: number;
  };
}

const PAGE_SIZE = 5;

function formatActivityLine(entry: ActivityEntry): string {
  const ts = Math.floor(new Date(entry.createdAt).getTime() / 1000);
  const timeTag = !Number.isNaN(ts) && ts > 0 ? `<t:${ts}:R>` : "";
  const mediaPrefix = entry.mediaType ? `[${entry.mediaType}] ` : "";
  const title = entry.title ? `**${truncateText(entry.title, 80)}**` : "";

  switch (entry.type) {
    case "STATUS_POST":
      return `**Status Post** ${timeTag}\n${truncateText(entry.content || "", 180)}`;
    case "LIST_COMPLETED":
      return `${mediaPrefix}Completed ${title}${entry.score ? ` (Score: ${entry.score})` : ""} • ${timeTag}`;
    case "LIST_PROGRESS_UPDATED":
      return `${mediaPrefix}Updated progress on ${title}${entry.progress !== null && entry.progress !== undefined ? ` to **${entry.progress}**` : ""} • ${timeTag}`;
    case "LIST_STATUS_UPDATED":
      return `${mediaPrefix}Updated ${title}${entry.status ? ` status to **${entry.status}**` : ""} • ${timeTag}`;
    case "LIST_SCORE_UPDATED":
      return `${mediaPrefix}Rated ${title}${entry.score !== null && entry.score !== undefined ? ` **${entry.score}**` : ""} • ${timeTag}`;
    case "LIST_ITEM_ADDED":
      return `${mediaPrefix}Added ${title} to list • ${timeTag}`;
    case "FAVORITE_ADDED":
      return `${mediaPrefix}Favorited ${title} • ${timeTag}`;
    case "REVIEW_POSTED":
      return `${mediaPrefix}Posted a review for ${title} • ${timeTag}`;
    case "FRIEND_ADDED":
      return `Added a new friend • ${timeTag}`;
    default:
      return `${mediaPrefix}${entry.type.replace(/_/g, " ").toLowerCase()}${title ? ` — ${title}` : ""} • ${timeTag}`;
  }
}

export default class EleuthiaActivitySubCommand extends SubCommand {
  constructor() {
    super(client, {
      name: "eleuthia.activity",
      enabled: true,
      docs: `### Summary
View a user's recent Eleuthia activity feed (5 entries per page).

### Usage
\`/eleuthia activity [user]\``,
    });
  }

  public async slashCommandExecute(
    interaction: ChatInputCommandInteraction,
  ): Promise<void> {
    const target = await resolveEleuthiaTarget(interaction);
    if (!target) return;

    await interaction.deferReply();

    const data = await fetchElysiaJson<ActivityResponse>(
      `/eleuthia/users/${encodeURIComponent(target.eleuthiaUserId)}/activity?page=1&limit=25`,
    );

    if (!data) {
      const errorEmbed = new EmbedBuilder()
        .setColor("Red")
        .setTitle("Activity Unavailable")
        .setDescription("Could not reach the Eleuthia API to load activity.")
        .setTimestamp()
        .setFooter({
          text: `Requested by ${interaction.user.username}`,
          iconURL: interaction.user.displayAvatarURL(),
        });
      await interaction.editReply({ embeds: [errorEmbed] });
      return;
    }

    const activities = data.activities || [];
    const webBase = getWebBaseUrl();
    const activityUrl = webBase
      ? `${webBase}/eleuthia/users/${target.eleuthiaUserId}?tab=activity`
      : null;

    if (activities.length === 0) {
      const emptyEmbed = new EmbedBuilder()
        .setColor(0x5865f2)
        .setTitle(`${target.username}'s Eleuthia Activity`)
        .setThumbnail(target.discordUser.displayAvatarURL({ size: 256 }))
        .setDescription("No public activity recorded yet.")
        .setTimestamp()
        .setFooter({
          text: `Eleuthia Activity • Requested by ${interaction.user.username}`,
          iconURL: interaction.user.displayAvatarURL(),
        });

      await interaction.editReply({ embeds: [emptyEmbed] });
      return;
    }

    const totalPages = Math.ceil(activities.length / PAGE_SIZE);
    const pages: EmbedBuilder[] = [];

    for (let pageIdx = 0; pageIdx < totalPages; pageIdx++) {
      const slice = activities.slice(
        pageIdx * PAGE_SIZE,
        (pageIdx + 1) * PAGE_SIZE,
      );

      const lines = slice.map((entry, i) => {
        const num = pageIdx * PAGE_SIZE + i + 1;
        return `**${num}.** ${formatActivityLine(entry)}`;
      });

      const embed = new EmbedBuilder()
        .setColor(0x5865f2)
        .setTitle(`${target.username}'s Eleuthia Activity`)
        .setThumbnail(target.discordUser.displayAvatarURL({ size: 256 }))
        .setDescription(lines.join("\n\n"))
        .setTimestamp()
        .setFooter({
          text: `Page ${pageIdx + 1} of ${totalPages} • Eleuthia Activity • Requested by ${interaction.user.username}`,
          iconURL: interaction.user.displayAvatarURL(),
        });

      if (activityUrl && isValidHttpUrl(activityUrl)) {
        embed.setURL(activityUrl);
      }

      pages.push(embed);
    }

    let currentPage = 0;

    const getRow = (idx: number, disabled = false) =>
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId("eleuthia_activity_prev")
          .setLabel("Previous")
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(disabled || idx === 0),
        new ButtonBuilder()
          .setCustomId("eleuthia_activity_page")
          .setLabel(`Page ${idx + 1}/${pages.length}`)
          .setStyle(ButtonStyle.Primary)
          .setDisabled(true),
        new ButtonBuilder()
          .setCustomId("eleuthia_activity_next")
          .setLabel("Next")
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(disabled || idx === pages.length - 1),
      );

    await interaction.editReply({
      embeds: [pages[currentPage]!],
      components: pages.length > 1 ? [getRow(currentPage)] : [],
    });

    if (pages.length <= 1) return;

    const reply = await interaction.fetchReply();
    const collector = reply.createMessageComponentCollector({
      componentType: ComponentType.Button,
      time: 120000,
    });

    collector.on("collect", async (i) => {
      if (i.user.id !== interaction.user.id) {
        await i.reply({
          content: "Run `/eleuthia activity` yourself to browse pages!",
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      if (i.customId === "eleuthia_activity_prev" && currentPage > 0) {
        currentPage--;
      } else if (
        i.customId === "eleuthia_activity_next" &&
        currentPage < pages.length - 1
      ) {
        currentPage++;
      }

      await i.update({
        embeds: [pages[currentPage]!],
        components: [getRow(currentPage)],
      });
    });

    collector.on("end", async () => {
      await interaction
        .editReply({ components: [getRow(currentPage, true)] })
        .catch(() => null);
    });
  }
}
