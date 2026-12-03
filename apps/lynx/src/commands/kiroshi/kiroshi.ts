import {
  ApplicationCommandOptionType,
  ChatInputCommandInteraction,
} from "discord.js"
import { Command } from "../../structures/Command"
import { client } from "../../index"

export default class KiroshiCommand extends Command {
  constructor() {
    super({
      name: "kiroshi",
      description: "Search the web using Kiroshi.",
      category: "Kiroshi",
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
          name: "search",
          description:
            "Search the web using Kiroshi (Eleuthia-connected users only).",
          type: ApplicationCommandOptionType.Subcommand,
          options: [
            {
              name: "query",
              description: "What do you want to search for?",
              type: ApplicationCommandOptionType.String,
              required: true,
            },
            {
              name: "category",
              description: "Search category (default: general)",
              type: ApplicationCommandOptionType.String,
              required: false,
              choices: [
                { name: "General", value: "general" },
                { name: "Images", value: "images" },
                { name: "Videos", value: "videos" },
                { name: "News", value: "news" },
                { name: "IT & Tech", value: "it" },
                { name: "Science", value: "science" },
                { name: "Files", value: "files" },
                { name: "Social Media", value: "social_media" },
              ],
            },
            {
              name: "safesearch",
              description: "SafeSearch level (default: Off)",
              type: ApplicationCommandOptionType.String,
              required: false,
              choices: [
                { name: "Off", value: "0" },
                { name: "Moderate", value: "1" },
                { name: "Strict", value: "2" },
              ],
            },
          ],
        },
      ],
      docs: `### Summary
Kiroshi web search commands.

### Usage
\`/kiroshi search <query> [category] [safesearch]\`

### Details
- **search**: Search the web via Kiroshi / SearXNG (requires an active Eleuthia connection).`,
    })
  }

  public async slashCommandExecute(
    _interaction: ChatInputCommandInteraction
  ): Promise<void> {
    // Logic is handled by subcommands
  }
}
