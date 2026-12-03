import {
  Events,
  MessageReaction,
  PartialMessageReaction,
  User,
  PartialUser,
} from "discord.js"
import { LynxClient } from "../client/client"
import { Event } from "../structures/Event"
import { rewindBuffer } from "../services/rewindBufferService"

export default class MessageReactionAddEvent extends Event {
  constructor(client: LynxClient) {
    super(client, {
      name: "MessageReactionAddEvent",
      type: Events.MessageReactionAdd,
      once: false,
      enabled: true,
      description: "Triggered when a reaction is added to a message.",
      docs: "Buffers reactions added and reactions received in rewindBuffer.",
    })
  }

  public async eventExecute(
    reaction: MessageReaction | PartialMessageReaction,
    user: User | PartialUser
  ) {
    if (user.partial) {
      try {
        await user.fetch()
      } catch {
        return
      }
    }
    if (user.bot) return

    if (reaction.partial) {
      try {
        await reaction.fetch()
      } catch {
        return
      }
    }

    if (reaction.message.partial) {
      try {
        await reaction.message.fetch()
      } catch {
        // Continue with available guildId even if message fetch fails
      }
    }

    const guildId = reaction.message.guildId
    if (!guildId) return

    const authorUserId = reaction.message.author?.id
    const emojiStr = reaction.emoji.id
      ? `<${reaction.emoji.animated ? "a" : ""}:${reaction.emoji.name}:${reaction.emoji.id}>`
      : (reaction.emoji.name ?? undefined)
    rewindBuffer.recordReaction(guildId, user.id, authorUserId, emojiStr)
  }
}
