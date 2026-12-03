import { Events, VoiceState } from "discord.js"
import { LynxClient } from "../client/client"
import { Event } from "../structures/Event"
import { rewindBuffer } from "../services/rewindBufferService"

export default class VoiceStateUpdateEvent extends Event {
  constructor(client: LynxClient) {
    super(client, {
      name: "VoiceStateUpdateEvent",
      type: Events.VoiceStateUpdate,
      once: false,
      enabled: true,
      description:
        "Triggered when a member joins, leaves, or switches a voice channel.",
      docs: "Tracks voice session duration and voice companions.",
    })
  }

  public async eventExecute(oldState: VoiceState, newState: VoiceState) {
    if (newState.member?.user.bot || oldState.member?.user.bot) return

    const guildId = newState.guild.id || oldState.guild.id
    const userId = newState.id

    const syncChannelSoloState = (channel: VoiceState["channel"]) => {
      if (!channel) return
      const humanMembers = channel.members.filter((m) => !m.user.bot)
      const isSolo = humanMembers.size <= 1
      for (const [memberId] of humanMembers) {
        rewindBuffer.updateSoloState(guildId, memberId, isSolo)
      }
    }

    const newChannelHumanCount =
      newState.channel?.members.filter((m) => !m.user.bot).size ?? 0

    const voiceDetails = {
      isStreaming: newState.streaming || false,
      isCamera: newState.selfVideo || false,
      isMuted: newState.selfMute || false,
      isDeafened: newState.selfDeaf || false,
      isSolo: newChannelHumanCount <= 1,
    }

    // Member joined a VC
    if (!oldState.channelId && newState.channelId) {
      rewindBuffer.handleVoiceJoin(
        guildId,
        userId,
        newState.channelId,
        voiceDetails
      )
      syncChannelSoloState(newState.channel)
      return
    }

    // Member left a VC
    if (oldState.channelId && !newState.channelId) {
      const companions = oldState.channel?.members.map((m) => m.id) || []
      rewindBuffer.handleVoiceLeave(guildId, userId, companions)
      syncChannelSoloState(oldState.channel)
      return
    }

    // Member moved between VCs
    if (
      oldState.channelId &&
      newState.channelId &&
      oldState.channelId !== newState.channelId
    ) {
      const companions = oldState.channel?.members.map((m) => m.id) || []
      rewindBuffer.handleVoiceLeave(guildId, userId, companions)
      rewindBuffer.handleVoiceJoin(
        guildId,
        userId,
        newState.channelId,
        voiceDetails
      )
      syncChannelSoloState(oldState.channel)
      syncChannelSoloState(newState.channel)
      return
    }

    // Member toggled streaming, camera, mute, or deafen in the same VC
    if (
      oldState.channelId &&
      newState.channelId &&
      oldState.channelId === newState.channelId
    ) {
      rewindBuffer.handleVoiceUpdate(
        guildId,
        userId,
        newState.channelId,
        voiceDetails
      )
      return
    }
  }
}
