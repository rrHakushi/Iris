import crypto from "node:crypto";
import {
  ActionRowBuilder,
  AutocompleteInteraction,
  ButtonBuilder,
  ButtonStyle,
  ChatInputCommandInteraction,
  EmbedBuilder,
  MessageFlags,
} from "discord.js";
import { and } from "@NamelessLiberty/db";
import { getSupportedProviders } from "@NamelessLiberty/connections";
import { SubCommand } from "../../structures/SubCommand";
import { client } from "../../index";

export default class EleuthiaConnectSubCommand extends SubCommand {
  constructor() {
    super(client, {
      name: "eleuthia.connect",
      enabled: true,
      docs: `### Summary
Generate a unique, expiring URL to connect Discord or other Eleuthia integrations.

### Usage
\`/eleuthia connect [provider]\`

### Details
- If your Discord account is not yet linked to Eleuthia, only \`Discord\` is available.
- Once linked, \`provider\` dynamically lists all Eleuthia integrations you have not yet connected.`,
    });
  }

  private async getDiscordConnection(discordUserId: string) {
    return this.client.prisma.orm.public.Connection.where((c) =>
      and(
        c.provider.eq("DISCORD"),
        c.externalId.eq(discordUserId),
        c.status.eq("CONNECTED"),
      ),
    ).first();
  }

  public async autoComplete(interaction: AutocompleteInteraction): Promise<void> {
    const focusedValue = interaction.options.getFocused().toLowerCase().trim();
    const discordConn = await this.getDiscordConnection(interaction.user.id);

    if (!discordConn) {
      const choices = [{ name: "Discord", value: "DISCORD" }].filter(
        (c) =>
          !focusedValue ||
          c.name.toLowerCase().includes(focusedValue) ||
          c.value.toLowerCase().includes(focusedValue),
      );
      await interaction.respond(choices);
      return;
    }

    const userConnections = await this.client.prisma.orm.public.Connection.where(
      (c) => and(c.userId.eq(discordConn.userId), c.status.eq("CONNECTED")),
    ).all();

    const connectedProviders = new Set(
      userConnections.map((c) => c.provider.toUpperCase()),
    );

    const available = getSupportedProviders()
      .filter((p) => !connectedProviders.has(p.provider.toUpperCase()))
      .filter(
        (p) =>
          !focusedValue ||
          p.name.toLowerCase().includes(focusedValue) ||
          p.provider.toLowerCase().includes(focusedValue),
      )
      .slice(0, 25)
      .map((p) => ({
        name: p.name,
        value: p.provider,
      }));

    await interaction.respond(available);
  }

  public async slashCommandExecute(
    interaction: ChatInputCommandInteraction,
  ): Promise<void> {
    const baseUrl = process.env.NEXT_PUBLIC_URL?.replace(/\/+$/, "");

    if (!baseUrl) {
      const errorEmbed = new EmbedBuilder()
        .setColor("Red")
        .setTitle("Configuration Error")
        .setDescription(
          "Eleuthia connection URL is not configured (`NEXT_PUBLIC_URL` is missing).",
        )
        .setTimestamp()
        .setFooter({
          text: `Requested by ${interaction.user.username}`,
          iconURL: interaction.user.displayAvatarURL(),
        });

      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const requestedProvider = interaction.options
      .getString("provider")
      ?.trim()
      .toUpperCase();
    const discordConn = await this.getDiscordConnection(interaction.user.id);

    // Not yet linked to Eleuthia -> only Discord connection is allowed
    if (!discordConn) {
      if (requestedProvider && requestedProvider !== "DISCORD") {
        const errorEmbed = new EmbedBuilder()
          .setColor("Red")
          .setTitle("Discord Not Connected")
          .setDescription(
            "You need to connect your Discord account to Eleuthia first before linking other services. Run `/eleuthia connect` without a provider (or choose **Discord**).",
          )
          .setTimestamp()
          .setFooter({
            text: `Requested by ${interaction.user.username}`,
            iconURL: interaction.user.displayAvatarURL(),
          });

        await interaction.reply({
          embeds: [errorEmbed],
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      const ttlSeconds = 300;
      const expiresAt = Math.floor(Date.now() / 1000) + ttlSeconds;
      const token = crypto.randomUUID();
      await this.client.cache.set(
        `lynx:eleuthia:connect:${token}`,
        {
          discordUserId: interaction.user.id,
          username: interaction.user.username,
          provider: "DISCORD",
        },
        ttlSeconds,
      );

      const connectUrl = `${baseUrl}/eleuthia/connect/discord?token=${encodeURIComponent(token)}`;
      const embed = new EmbedBuilder()
        .setColor(0x5865f2)
        .setTitle("Connect Discord to Eleuthia")
        .setDescription(
          `Click the button below to link your Discord account (**${interaction.user.username}**) to your Eleuthia account.\n\n⏳ This unique link expires <t:${expiresAt}:R>.`,
        )
        .setTimestamp()
        .setFooter({
          text: `Requested by ${interaction.user.username}`,
          iconURL: interaction.user.displayAvatarURL(),
        });

      const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setLabel("Connect to Eleuthia")
          .setStyle(ButtonStyle.Link)
          .setURL(connectUrl),
      );

      await interaction.reply({
        embeds: [embed],
        components: [row],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Already linked to Eleuthia, no specific provider chosen
    if (!requestedProvider || requestedProvider === "DISCORD") {
      const settingsUrl = `${baseUrl}/?tab=connections`;
      const embed = new EmbedBuilder()
        .setColor(0x57f287)
        .setTitle("Already Connected to Eleuthia")
        .setDescription(
          `Your Discord account (**${interaction.user.username}**) is already linked to Eleuthia.\n\nUse \`/eleuthia connect provider:<service>\` to link another integration, or manage your connections below.`,
        )
        .setTimestamp()
        .setFooter({
          text: `Requested by ${interaction.user.username}`,
          iconURL: interaction.user.displayAvatarURL(),
        });

      const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setLabel("Manage Connections")
          .setStyle(ButtonStyle.Link)
          .setURL(settingsUrl),
      );

      await interaction.reply({
        embeds: [embed],
        components: [row],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const providerMeta = getSupportedProviders().find(
      (p) => p.provider.toUpperCase() === requestedProvider,
    );

    if (!providerMeta) {
      const errorEmbed = new EmbedBuilder()
        .setColor("Red")
        .setTitle("Unknown Provider")
        .setDescription(
          `\`${requestedProvider}\` is not a supported Eleuthia connection provider.`,
        )
        .setTimestamp()
        .setFooter({
          text: `Requested by ${interaction.user.username}`,
          iconURL: interaction.user.displayAvatarURL(),
        });

      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const existingTarget = await this.client.prisma.orm.public.Connection.where(
      (c) =>
        and(
          c.userId.eq(discordConn.userId),
          c.provider.eq(providerMeta.provider),
          c.status.eq("CONNECTED"),
        ),
    ).first();

    if (existingTarget) {
      const settingsUrl = `${baseUrl}/?tab=connections`;
      const embed = new EmbedBuilder()
        .setColor(0x57f287)
        .setTitle(`${providerMeta.name} Already Connected`)
        .setDescription(
          `**${providerMeta.name}** is already connected to your Eleuthia account. Manage it in your Connections settings or use \`/eleuthia disconnect\`.`,
        )
        .setTimestamp()
        .setFooter({
          text: `Requested by ${interaction.user.username}`,
          iconURL: interaction.user.displayAvatarURL(),
        });

      const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setLabel("Manage Connections")
          .setStyle(ButtonStyle.Link)
          .setURL(settingsUrl),
      );

      await interaction.reply({
        embeds: [embed],
        components: [row],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const ttlSeconds = 300;
    const expiresAt = Math.floor(Date.now() / 1000) + ttlSeconds;
    const token = crypto.randomUUID();
    await this.client.cache.set(
      `lynx:eleuthia:connect:${token}`,
      {
        discordUserId: interaction.user.id,
        username: interaction.user.username,
        provider: providerMeta.provider,
      },
      ttlSeconds,
    );

    const connectUrl = providerMeta.capabilities.supportsOAuth
      ? `${baseUrl}/eleuthia/connect/${providerMeta.provider.toLowerCase()}?token=${encodeURIComponent(token)}`
      : `${baseUrl}/?tab=connections`;

    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle(`Connect ${providerMeta.name} to Eleuthia`)
      .setDescription(
        providerMeta.capabilities.supportsOAuth
          ? `Click the button below to connect **${providerMeta.name}** to your Eleuthia account.\n\n⏳ This unique link expires <t:${expiresAt}:R>.`
          : `**${providerMeta.name}** uses manual credentials / API key setup. Click below to open your Eleuthia Connections settings.`,
      )
      .setTimestamp()
      .setFooter({
        text: `Requested by ${interaction.user.username}`,
        iconURL: interaction.user.displayAvatarURL(),
      });

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setLabel(`Connect ${providerMeta.name}`)
        .setStyle(ButtonStyle.Link)
        .setURL(connectUrl),
    );

    await interaction.reply({
      embeds: [embed],
      components: [row],
      flags: MessageFlags.Ephemeral,
    });
  }
}
