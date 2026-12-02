import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChatInputCommandInteraction,
  ComponentType,
  EmbedBuilder,
  MessageFlags,
} from "discord.js";
import { and } from "@NamelessLiberty/db";
import { SubCommand } from "../../structures/SubCommand";
import { client } from "../../index";

interface SearxResultItem {
  title: string;
  url: string;
  content: string;
  score: number;
}

interface KiroshiAnswer {
  answer: string;
  url?: string;
  engine?: string;
}

interface KiroshiSearchPayload {
  query: string;
  category: string;
  results: SearxResultItem[];
  answers: KiroshiAnswer[];
  responseTimeMs: number;
}

const PAGE_SIZE = 5;

function truncate(text: string | undefined | null, maxLength: number): string {
  if (!text) return "";
  const str = String(text).replace(/\s+/g, " ").trim();
  if (str.length <= maxLength) return str;
  return `${str.slice(0, Math.max(0, maxLength - 3))}...`;
}

function clampLength(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, Math.max(0, maxLength - 3))}...`;
}

function getHostname(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, "");
  } catch {
    return "Open Link";
  }
}

export default class KiroshiSearchSubCommand extends SubCommand {
  constructor() {
    super(client, {
      name: "kiroshi.search",
      enabled: true,
      docs: `### Summary
Search the web via Kiroshi / SearXNG with paginated results (5 per tab).

### Usage
\`/kiroshi search <query> [category] [safesearch]\`

### Details
- Requires an active Discord ↔ Eleuthia connection (\`/eleuthia connect\`).
- Displays 5 results per page with interactive Previous / Next navigation.`,
    });
  }

  public async slashCommandExecute(
    interaction: ChatInputCommandInteraction,
  ): Promise<void> {
    const discordConn = await this.client.prisma.orm.public.Connection.where(
      (c) =>
        and(
          c.provider.eq("DISCORD"),
          c.externalId.eq(interaction.user.id),
          c.status.eq("CONNECTED"),
        ),
    ).first();

    if (!discordConn) {
      const embed = new EmbedBuilder()
        .setColor("Red")
        .setTitle("Eleuthia Connection Required")
        .setDescription(
          "Only users connected to **Eleuthia** can use `/kiroshi search`.\n\nRun `/eleuthia connect` to link your Discord account first.",
        )
        .setTimestamp()
        .setFooter({
          text: `Requested by ${interaction.user.username}`,
          iconURL: interaction.user.displayAvatarURL(),
        });

      await interaction.reply({
        embeds: [embed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const searxBase = process.env.SEARXNG_URL;
    if (!searxBase) {
      const embed = new EmbedBuilder()
        .setColor("Red")
        .setTitle("Configuration Error")
        .setDescription("Kiroshi search backend (`SEARXNG_URL`) is not configured.")
        .setTimestamp()
        .setFooter({
          text: `Requested by ${interaction.user.username}`,
          iconURL: interaction.user.displayAvatarURL(),
        });

      await interaction.reply({
        embeds: [embed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const query = interaction.options.getString("query", true).trim();
    const category = (interaction.options.getString("category") || "general").toLowerCase();
    const safesearch = interaction.options.getString("safesearch") || "0";

    await interaction.deferReply();

    const cacheKey = `lynx:kiroshi:search:v3:${category}:${safesearch}:${query.toLowerCase()}`;
    let payload = await this.client.cache.get<KiroshiSearchPayload>(cacheKey);

    if (!payload) {
      const searchUrl = new URL("/search", searxBase);
      searchUrl.searchParams.set("q", query);
      searchUrl.searchParams.set("format", "json");
      searchUrl.searchParams.set("safesearch", safesearch);
      if (category !== "general") {
        searchUrl.searchParams.set(
          "categories",
          category === "social_media" ? "social media" : category,
        );
      }

      const startTime = performance.now();
      let res: Response;
      try {
        res = await globalThis.fetch(searchUrl.toString(), {
          headers: {
            Accept: "application/json",
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 IRIS-Search/1.0",
          },
        });
      } catch (err: unknown) {
        this.logger.error(`Kiroshi search request failed: ${err}`);
        const embed = new EmbedBuilder()
          .setColor("Red")
          .setTitle("Search Failed")
          .setDescription("Could not reach the Kiroshi search backend.")
          .setTimestamp()
          .setFooter({
            text: `Requested by ${interaction.user.username}`,
            iconURL: interaction.user.displayAvatarURL(),
          });
        await interaction.editReply({ embeds: [embed] });
        return;
      }

      if (!res.ok) {
        const embed = new EmbedBuilder()
          .setColor("Red")
          .setTitle("Search Failed")
          .setDescription(`Search backend returned HTTP ${res.status}.`)
          .setTimestamp()
          .setFooter({
            text: `Requested by ${interaction.user.username}`,
            iconURL: interaction.user.displayAvatarURL(),
          });
        await interaction.editReply({ embeds: [embed] });
        return;
      }

      const json = (await res.json().catch(() => null)) as {
        query?: string;
        results?: Array<Record<string, unknown>>;
        answers?: unknown[];
      } | null;

      if (!json) {
        const embed = new EmbedBuilder()
          .setColor("Red")
          .setTitle("Search Failed")
          .setDescription("Failed to parse response from Kiroshi search backend.")
          .setTimestamp()
          .setFooter({
            text: `Requested by ${interaction.user.username}`,
            iconURL: interaction.user.displayAvatarURL(),
          });
        await interaction.editReply({ embeds: [embed] });
        return;
      }

      const durationMs = Math.round(performance.now() - startTime);
      const rawResults = Array.isArray(json.results) ? json.results : [];
      const results: SearxResultItem[] = rawResults
        .filter((item) => typeof item.url === "string" && item.url.length > 0)
        .map((item) => ({
          title: String(item.title || item.name || "Result"),
          url: String(item.url),
          content: String(item.content || item.snippet || ""),
          score: typeof item.score === "number" ? item.score : 0,
        }))
        .sort((a, b) => b.score - a.score);

      const answers: KiroshiAnswer[] = Array.isArray(json.answers)
        ? json.answers
            .map((a): KiroshiAnswer | null => {
              if (typeof a === "string") return { answer: a };
              if (a && typeof a === "object") {
                const obj = a as Record<string, unknown>;
                if (typeof obj.answer === "string" && obj.answer.trim()) {
                  return {
                    answer: obj.answer,
                    url: typeof obj.url === "string" ? obj.url : undefined,
                    engine: typeof obj.engine === "string" ? obj.engine : undefined,
                  };
                }
              }
              return null;
            })
            .filter((a): a is KiroshiAnswer => a !== null)
        : [];

      payload = {
        query: json.query || query,
        category,
        results,
        answers,
        responseTimeMs: durationMs,
      };

      await this.client.cache.set(cacheKey, payload, 60);
    }

    if (payload.results.length === 0) {
      const emptyEmbed = new EmbedBuilder()
        .setColor(0x5865f2)
        .setTitle(truncate(`Kiroshi Search: ${payload.query}`, 256))
        .setDescription("No results found for your query.")
        .setTimestamp()
        .setFooter({
          text: `Kiroshi Search • Requested by ${interaction.user.username}`,
          iconURL: interaction.user.displayAvatarURL(),
        });

      await interaction.editReply({ embeds: [emptyEmbed] });
      return;
    }

    const totalPages = Math.ceil(payload.results.length / PAGE_SIZE);
    const pages: EmbedBuilder[] = [];

    for (let pageIdx = 0; pageIdx < totalPages; pageIdx++) {
      const slice = payload.results.slice(
        pageIdx * PAGE_SIZE,
        (pageIdx + 1) * PAGE_SIZE,
      );

      const topAnswer = payload.answers[0];
      const answerBanner =
        pageIdx === 0 && topAnswer
          ? `**Instant Answer:** ${truncate(topAnswer.answer, 320)}${
              topAnswer.url
                ? ` ([${getHostname(topAnswer.url)}](${topAnswer.url}))`
                : ""
            }\n\n`
          : "";

      const resultBlocks = slice.map((item, i) => {
        const rank = pageIdx * PAGE_SIZE + i + 1;
        const safeTitle = truncate(item.title, 120).replace(/[\[\]]/g, "");
        const host = getHostname(item.url);
        const snippet = item.content
          ? truncate(item.content, 200)
          : "No description provided.";
        return `**${rank}. [${safeTitle}](${item.url})** • \`${host}\`\n${snippet}`;
      });

      const header = `Found **${payload.results.length}** results (${payload.responseTimeMs}ms) • Category: \`${payload.category}\``;
      const fullDescription = clampLength(
        `${header}\n\n${answerBanner}${resultBlocks.join("\n\n")}`,
        4096,
      );

      const embed = new EmbedBuilder()
        .setColor(0x5865f2)
        .setTitle(truncate(`Kiroshi Search: ${payload.query}`, 256))
        .setDescription(fullDescription)
        .setTimestamp()
        .setFooter({
          text: `Page ${pageIdx + 1} of ${totalPages} • Kiroshi Search • Requested by ${interaction.user.username}`,
          iconURL: interaction.user.displayAvatarURL(),
        });

      pages.push(embed);
    }

    let currentPage = 0;

    const getRow = (idx: number, disabled = false) =>
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId("kiroshi_prev")
          .setLabel("Previous")
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(disabled || idx === 0),
        new ButtonBuilder()
          .setCustomId("kiroshi_page")
          .setLabel(`Page ${idx + 1}/${pages.length}`)
          .setStyle(ButtonStyle.Primary)
          .setDisabled(true),
        new ButtonBuilder()
          .setCustomId("kiroshi_next")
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
          content: "Run `/kiroshi search` yourself to browse your own results!",
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      if (i.customId === "kiroshi_prev" && currentPage > 0) {
        currentPage--;
      } else if (i.customId === "kiroshi_next" && currentPage < pages.length - 1) {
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
