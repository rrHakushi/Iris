import {
  ApplicationCommandOptionType,
  ChatInputCommandInteraction,
  EmbedBuilder,
  MessageFlags,
} from "discord.js";
import { Command } from "../../structures/Command";
import { client } from "../../index";

export default class AvatarCommand extends Command {
  constructor() {
    super({
      name: "avatar",
      description: "Get a user's avatar.",
      category: "Misc",
      cooldown: 3,
      nsfw: false,
      clientPermissions: ["SendMessages"],
      userPermissions: ["SendMessages"],
      dev: client.mode,
      enabled: true,
      cooldownFilteredUsers: [],
      serverOnly: [],
      userOnly: [],
      options: [
        {
          name: "user",
          description: "The user to get the avatar of",
          type: ApplicationCommandOptionType.User,
          required: false,
        },
        {
          name: "server",
          description: "Get the server avatar if applicable",
          type: ApplicationCommandOptionType.Boolean,
          required: false,
        },
        {
          name: "guild",
          description: "Get the server's icon instead of a user's avatar",
          type: ApplicationCommandOptionType.Boolean,
          required: false,
        },
      ],
      allowDm: true,
      docs: `### Summary
View a user's avatar or the server's icon in high resolution.

### Usage
\`/avatar [user] [server] [guild]\`

### Details
- \`server\`: If true, shows the member's server-specific avatar.
- \`guild\`: If true, shows the server's icon instead of a user's avatar.
- Provides direct download links for PNG, JPG, and WEBP formats.`,
    });
  }

  async slashCommandExecute(interaction: ChatInputCommandInteraction) {
    const user = interaction.options.getUser("user") || interaction.user;
    const server = interaction.options.getBoolean("server") || false;
    const guild = interaction.options.getBoolean("guild") || false;

    const embed = new EmbedBuilder()
      .setColor("Random")
      .setTimestamp()
      .setFooter({
        text: `Requested by ${interaction.user.username}`,
        iconURL: interaction.user.displayAvatarURL(),
      });

    if (guild) {
      if (!interaction.guild) {
        embed
          .setColor("Red")
          .setTitle("Error")
          .setDescription("This option can only be used in a server.");
        return interaction.reply({
          embeds: [embed],
          flags: MessageFlags.Ephemeral,
        });
      }

      const guildIconUrl = interaction.guild.iconURL({ size: 4096 });
      if (!guildIconUrl) {
        embed
          .setColor("Red")
          .setTitle("Error")
          .setDescription("This server does not have an icon.");
        return interaction.reply({
          embeds: [embed],
          flags: MessageFlags.Ephemeral,
        });
      }

      embed.setTitle(`Server Icon for **${interaction.guild.name}**`);
      embed.setImage(guildIconUrl);

      const png = guildIconUrl.replace("webp", "png");
      const jpg = guildIconUrl.replace("webp", "jpg");
      embed.setDescription(
        `[WEBP](${guildIconUrl}) | [PNG](${png}) | [JPG](${jpg})`,
      );

      return interaction.reply({ embeds: [embed] });
    }

    const member = interaction.guild
      ? await interaction.guild.members.fetch(user.id).catch(() => null)
      : null;

    const nameLabel = member?.nickname
      ? `**${member.nickname}** (${user.username})`
      : `**${user.username}**`;

    let avatarUrl: string;
    let description: string;

    if (server && member?.avatar) {
      avatarUrl =
        member.avatarURL({ size: 4096 }) ??
        member.displayAvatarURL({ size: 4096 });
      description = `Server Avatar for ${nameLabel}`;
    } else {
      avatarUrl = user.displayAvatarURL({ size: 4096 });
      description = `Avatar for ${nameLabel}`;
    }

    embed.setTitle(description);
    embed.setImage(avatarUrl);

    // Add download link
    const png = avatarUrl.replace("webp", "png");
    const jpg = avatarUrl.replace("webp", "jpg");
    embed.setDescription(
      `[WEBP](${avatarUrl}) | [PNG](${png}) | [JPG](${jpg})`,
    );

    return interaction.reply({ embeds: [embed] });
  }
}
