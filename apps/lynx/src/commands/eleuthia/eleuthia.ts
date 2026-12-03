import {
  ApplicationCommandOptionType,
  ChatInputCommandInteraction,
} from "discord.js"
import { Command } from "../../structures/Command"
import { client } from "../../index"

export default class EleuthiaCommand extends Command {
  constructor() {
    super({
      name: "eleuthia",
      description: "Manage your Eleuthia account connections.",
      category: "Eleuthia",
      cooldown: 5,
      nsfw: false,
      clientPermissions: ["SendMessages", "EmbedLinks"],
      userPermissions: ["SendMessages", "UseApplicationCommands"],
      dev: client.mode,
      enabled: true,
      cooldownFilteredUsers: [],
      serverOnly: [],
      userOnly: [],
      allowDm: true,
      options: [
        {
          name: "connect",
          description:
            "Get a unique link to connect Discord or third-party accounts to Eleuthia.",
          type: ApplicationCommandOptionType.Subcommand,
          options: [
            {
              name: "provider",
              description:
                "Service to connect (only Discord if not yet linked)",
              type: ApplicationCommandOptionType.String,
              required: false,
              autocomplete: true,
            },
          ],
        },
        {
          name: "disconnect",
          description:
            "Disconnect a linked service from your Eleuthia account.",
          type: ApplicationCommandOptionType.Subcommand,
          options: [
            {
              name: "connection",
              description: "The connected service to remove",
              type: ApplicationCommandOptionType.String,
              required: true,
              autocomplete: true,
            },
          ],
        },
        {
          name: "profile",
          description: "View a user's Eleuthia profile.",
          type: ApplicationCommandOptionType.Subcommand,
          options: [
            {
              name: "user",
              description: "Discord user to view (defaults to yourself)",
              type: ApplicationCommandOptionType.User,
              required: false,
            },
          ],
        },
        {
          name: "activity",
          description: "View a user's recent Eleuthia activity.",
          type: ApplicationCommandOptionType.Subcommand,
          options: [
            {
              name: "user",
              description: "Discord user to view (defaults to yourself)",
              type: ApplicationCommandOptionType.User,
              required: false,
            },
          ],
        },
        {
          name: "favorites",
          description: "View a user's Eleuthia favorites split by category.",
          type: ApplicationCommandOptionType.Subcommand,
          options: [
            {
              name: "user",
              description: "Discord user to view (defaults to yourself)",
              type: ApplicationCommandOptionType.User,
              required: false,
            },
          ],
        },
        {
          name: "stats",
          description: "View a user's Eleuthia media statistics.",
          type: ApplicationCommandOptionType.Subcommand,
          options: [
            {
              name: "user",
              description: "Discord user to view (defaults to yourself)",
              type: ApplicationCommandOptionType.User,
              required: false,
            },
          ],
        },
      ],
      docs: `### Summary
Manage Eleuthia account connections and view Eleuthia profiles directly from Discord.

### Usage
\`/eleuthia <subcommand> [options]\`

### Details
- **connect**: Generate a unique 5-minute link to connect Discord or other Eleuthia integrations.
- **disconnect**: Remove an active connection from your Eleuthia account.
- **profile**: View a user's Eleuthia profile, bio, status, connections, and links.
- **activity**: Browse a user's recent Eleuthia activity feed.
- **favorites**: Browse a user's favorites split into category tabs.
- **stats**: View a user's media consumption statistics.`,
    })
  }

  public async slashCommandExecute(
    _interaction: ChatInputCommandInteraction
  ): Promise<void> {
    // Logic is handled by subcommands
  }
}
