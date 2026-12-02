import {
  AutocompleteInteraction,
  ChatInputCommandInteraction,
  EmbedBuilder,
  MessageFlags,
} from "discord.js";
import { and } from "@NamelessLiberty/db";
import { SubCommand } from "../../structures/SubCommand";
import { client } from "../../index";

export default class EleuthiaDisconnectSubCommand extends SubCommand {
  constructor() {
    super(client, {
      name: "eleuthia.disconnect",
      enabled: true,
      docs: `### Summary
Disconnect a linked integration from your Eleuthia account.

### Usage
\`/eleuthia disconnect <connection>\`

### Details
- Lists all active connections linked to your Eleuthia account via autocomplete.
- Removes the selected connection immediately.`,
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
      await interaction.respond([]);
      return;
    }

    const connections = await this.client.prisma.orm.public.Connection.where(
      (c) => and(c.userId.eq(discordConn.userId), c.status.eq("CONNECTED")),
    ).all();

    const choices = connections
      .filter((c) => {
        if (!focusedValue) return true;
        return (
          c.provider.toLowerCase().includes(focusedValue) ||
          (c.displayName?.toLowerCase().includes(focusedValue) ?? false)
        );
      })
      .slice(0, 25)
      .map((c) => ({
        name: c.displayName ? `${c.provider} (${c.displayName})` : c.provider,
        value: c.id,
      }));

    await interaction.respond(choices);
  }

  public async slashCommandExecute(
    interaction: ChatInputCommandInteraction,
  ): Promise<void> {
    const discordConn = await this.getDiscordConnection(interaction.user.id);

    if (!discordConn) {
      const errorEmbed = new EmbedBuilder()
        .setColor("Red")
        .setTitle("Not Connected")
        .setDescription(
          "Your Discord account is not linked to an Eleuthia account. Use `/eleuthia connect` to link it first.",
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

    const input = interaction.options.getString("connection", true).trim();
    const userConnections = await this.client.prisma.orm.public.Connection.where(
      (c) => and(c.userId.eq(discordConn.userId), c.status.eq("CONNECTED")),
    ).all();

    const target = userConnections.find(
      (c) =>
        c.id === input || c.provider.toUpperCase() === input.toUpperCase(),
    );

    if (!target) {
      const errorEmbed = new EmbedBuilder()
        .setColor("Red")
        .setTitle("Connection Not Found")
        .setDescription(
          "Could not find that active connection on your Eleuthia account.",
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

    await this.client.prisma.orm.public.Connection.where((c) =>
      c.id.eq(target.id),
    ).deleteAll();

    const label = target.displayName
      ? `**${target.provider}** (${target.displayName})`
      : `**${target.provider}**`;

    const successEmbed = new EmbedBuilder()
      .setColor("Green")
      .setTitle("Connection Removed")
      .setDescription(
        `Successfully disconnected ${label} from your Eleuthia account.`,
      )
      .setTimestamp()
      .setFooter({
        text: `Requested by ${interaction.user.username}`,
        iconURL: interaction.user.displayAvatarURL(),
      });

    await interaction.reply({
      embeds: [successEmbed],
      flags: MessageFlags.Ephemeral,
    });
  }
}
