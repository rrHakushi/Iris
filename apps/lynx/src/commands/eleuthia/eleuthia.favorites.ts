import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChatInputCommandInteraction,
  ComponentType,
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
  truncateText,
} from "../../utils/eleuthia";

interface FavoriteEntityItem {
  id: string;
  targetId: number;
  type: string;
  title?: string | null;
  name?: string | null;
  entity?: {
    title?: string | null;
    name?: string | null;
  } | null;
}

interface AllFavoritesResponse {
  success?: boolean;
  favorites?: Record<string, FavoriteEntityItem[]>;
  categories?: Record<string, FavoriteEntityItem[]>;
  counts?: Record<string, number>;
}

const CATEGORY_LABELS: Record<string, string> = {
  anime: "Anime",
  manga: "Manga",
  movie: "Movies",
  tv: "TV Series",
  game: "Games",
  book: "Books",
  character: "Characters",
  person: "People",
  studio: "Studios",
  other: "Other",
};

const PAGE_SIZE = 10;

function getFavoriteTitle(item: FavoriteEntityItem): string {
  return (
    item.title ||
    item.name ||
    item.entity?.title ||
    item.entity?.name ||
    `ID #${item.targetId}`
  );
}

export default class EleuthiaFavoritesSubCommand extends SubCommand {
  constructor() {
    super(client, {
      name: "eleuthia.favorites",
      enabled: true,
      docs: `### Summary
List a user's Eleuthia favorites split into category tabs.

### Usage
\`/eleuthia favorites [user]\``,
    });
  }

  public async slashCommandExecute(
    interaction: ChatInputCommandInteraction,
  ): Promise<void> {
    const target = await resolveEleuthiaTarget(interaction);
    if (!target) return;

    await interaction.deferReply();

    const data = await fetchElysiaJson<AllFavoritesResponse>(
      `/eleuthia/users/${encodeURIComponent(target.eleuthiaUserId)}/favorites/all`,
    );

    const categoryMap = data?.favorites ?? data?.categories;
    if (!categoryMap) {
      const errorEmbed = new EmbedBuilder()
        .setColor("Red")
        .setTitle("Favorites Unavailable")
        .setDescription("Could not reach the Eleuthia API to load favorites.")
        .setTimestamp()
        .setFooter({
          text: `Requested by ${interaction.user.username}`,
          iconURL: interaction.user.displayAvatarURL(),
        });
      await interaction.editReply({ embeds: [errorEmbed] });
      return;
    }

    const nonEmptyCategories = Object.entries(categoryMap).filter(
      ([, items]) => Array.isArray(items) && items.length > 0,
    );

    const webBase = getWebBaseUrl();
    const favUrl = webBase
      ? `${webBase}/eleuthia/users/${target.eleuthiaUserId}?tab=favorites`
      : null;

    if (nonEmptyCategories.length === 0) {
      const emptyEmbed = new EmbedBuilder()
        .setColor(0x5865f2)
        .setTitle(`${target.username}'s Eleuthia Favorites`)
        .setThumbnail(target.discordUser.displayAvatarURL({ size: 256 }))
        .setDescription("No favorites added yet.")
        .setTimestamp()
        .setFooter({
          text: `Eleuthia Favorites • Requested by ${interaction.user.username}`,
          iconURL: interaction.user.displayAvatarURL(),
        });

      await interaction.editReply({ embeds: [emptyEmbed] });
      return;
    }

    let selectedCat = nonEmptyCategories[0]![0];
    let currentPage = 0;

    const buildEmbed = (catKey: string, page: number) => {
      const items = categoryMap[catKey] || [];
      const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
      const safePage = Math.min(page, totalPages - 1);
      const slice = items.slice(
        safePage * PAGE_SIZE,
        (safePage + 1) * PAGE_SIZE,
      );

      const label = CATEGORY_LABELS[catKey] || catKey.toUpperCase();
      const listText = slice
        .map(
          (item, i) =>
            `**${safePage * PAGE_SIZE + i + 1}.** ${truncateText(getFavoriteTitle(item), 120)}`,
        )
        .join("\n");

      const embed = new EmbedBuilder()
        .setColor(0xeb459e)
        .setTitle(`${target.username}'s Favorites — ${label}`)
        .setThumbnail(target.discordUser.displayAvatarURL({ size: 256 }))
        .setDescription(
          `Total in **${label}**: ${items.length} (Overall: ${data?.counts?.total ?? items.length})\n\n${listText}`,
        )
        .setTimestamp()
        .setFooter({
          text: `Tab: ${label} • Page ${safePage + 1}/${totalPages} • Requested by ${interaction.user.username}`,
          iconURL: interaction.user.displayAvatarURL(),
        });

      if (favUrl && isValidHttpUrl(favUrl)) {
        embed.setURL(favUrl);
      }

      return { embed, totalPages, safePage };
    };

    const buildComponents = (
      catKey: string,
      page: number,
      totalPages: number,
      disabled = false,
    ) => {
      const rows: ActionRowBuilder<any>[] = [];

      if (nonEmptyCategories.length > 1) {
        const select = new StringSelectMenuBuilder()
          .setCustomId("eleuthia_fav_category")
          .setPlaceholder("Switch category tab")
          .setDisabled(disabled)
          .addOptions(
            nonEmptyCategories.slice(0, 25).map(([key, items]) => ({
              label: `${CATEGORY_LABELS[key] || key.toUpperCase()} (${items.length})`,
              value: key,
              default: key === catKey,
            })),
          );
        rows.push(new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(select));
      }

      if (totalPages > 1) {
        rows.push(
          new ActionRowBuilder<ButtonBuilder>().addComponents(
            new ButtonBuilder()
              .setCustomId("eleuthia_fav_prev")
              .setLabel("Previous")
              .setStyle(ButtonStyle.Secondary)
              .setDisabled(disabled || page === 0),
            new ButtonBuilder()
              .setCustomId("eleuthia_fav_page")
              .setLabel(`Page ${page + 1}/${totalPages}`)
              .setStyle(ButtonStyle.Primary)
              .setDisabled(true),
            new ButtonBuilder()
              .setCustomId("eleuthia_fav_next")
              .setLabel("Next")
              .setStyle(ButtonStyle.Secondary)
              .setDisabled(disabled || page === totalPages - 1),
          ),
        );
      }

      return rows;
    };

    const initial = buildEmbed(selectedCat, currentPage);
    const initialComponents = buildComponents(
      selectedCat,
      initial.safePage,
      initial.totalPages,
    );

    await interaction.editReply({
      embeds: [initial.embed],
      components: initialComponents,
    });

    if (initialComponents.length === 0) return;

    const reply = await interaction.fetchReply();
    const collector = reply.createMessageComponentCollector({
      time: 120000,
    });

    collector.on("collect", async (i) => {
      if (i.user.id !== interaction.user.id) {
        await i.reply({
          content: "Run `/eleuthia favorites` yourself to browse tabs!",
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      if (
        i.componentType === ComponentType.StringSelect &&
        i.customId === "eleuthia_fav_category"
      ) {
        selectedCat = i.values[0] || selectedCat;
        currentPage = 0;
      } else if (i.componentType === ComponentType.Button) {
        if (i.customId === "eleuthia_fav_prev" && currentPage > 0) {
          currentPage--;
        } else if (i.customId === "eleuthia_fav_next") {
          currentPage++;
        }
      }

      const next = buildEmbed(selectedCat, currentPage);
      currentPage = next.safePage;

      await i.update({
        embeds: [next.embed],
        components: buildComponents(selectedCat, next.safePage, next.totalPages),
      });
    });

    collector.on("end", async () => {
      const endState = buildEmbed(selectedCat, currentPage);
      await interaction
        .editReply({
          components: buildComponents(
            selectedCat,
            endState.safePage,
            endState.totalPages,
            true,
          ),
        })
        .catch(() => null);
    });
  }
}
