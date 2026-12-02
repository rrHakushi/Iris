import { ChatInputCommandInteraction, EmbedBuilder, MessageFlags, User } from "discord.js";
import { and } from "@NamelessLiberty/db";
import { client } from "../index";

export function getWebBaseUrl(): string | null {
  return process.env.NEXT_PUBLIC_URL?.replace(/\/+$/, "") || null;
}

export function getElysiaCandidateUrls(): string[] {
  const candidates: string[] = [];
  if (process.env.ELYSIA_URL) {
    candidates.push(process.env.ELYSIA_URL.replace(/\/+$/, ""));
  }
  candidates.push("http://localhost:4000");
  const web = getWebBaseUrl();
  if (web) {
    candidates.push(`${web}/elysia`);
  }
  return Array.from(new Set(candidates));
}

export async function resolveEleuthiaTarget(
  interaction: ChatInputCommandInteraction,
): Promise<{
  discordUser: User;
  eleuthiaUserId: string;
  username: string;
  customization: Record<string, unknown> | null;
  createdAt: Date;
} | null> {
  const targetDiscordUser = interaction.options.getUser("user") || interaction.user;

  const conn = await client.prisma.orm.public.Connection.where((c) =>
    and(
      c.provider.eq("DISCORD"),
      c.externalId.eq(targetDiscordUser.id),
      c.status.eq("CONNECTED"),
    ),
  ).first();

  if (!conn) {
    const isSelf = targetDiscordUser.id === interaction.user.id;
    const embed = new EmbedBuilder()
      .setColor("Red")
      .setTitle("Not Connected to Eleuthia")
      .setDescription(
        isSelf
          ? "Your Discord account is not linked to an Eleuthia account yet.\nRun `/eleuthia connect` to link it."
          : `**${targetDiscordUser.username}** has not linked their Discord account to Eleuthia yet.`,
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
    return null;
  }

  const user = await client.prisma.orm.public.User.where((u) =>
    u.id.eq(conn.userId),
  ).first();

  if (!user) {
    const embed = new EmbedBuilder()
      .setColor("Red")
      .setTitle("User Not Found")
      .setDescription("Could not find the linked Eleuthia user record.")
      .setTimestamp()
      .setFooter({
        text: `Requested by ${interaction.user.username}`,
        iconURL: interaction.user.displayAvatarURL(),
      });

    await interaction.reply({
      embeds: [embed],
      flags: MessageFlags.Ephemeral,
    });
    return null;
  }

  return {
    discordUser: targetDiscordUser,
    eleuthiaUserId: user.id,
    username: user.username,
    customization:
      user.customization && typeof user.customization === "object"
        ? (user.customization as Record<string, unknown>)
        : null,
    createdAt: new Date(user.createdAt as unknown as string | number | Date),
  };
}

export async function fetchElysiaJson<T>(apiPath: string): Promise<T | null> {
  for (const baseUrl of getElysiaCandidateUrls()) {
    try {
      const url = `${baseUrl}${apiPath}`;
      const res = await globalThis.fetch(url, {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) {
        console.warn(`[EleuthiaFetch] ${url} returned HTTP ${res.status}`);
        continue;
      }
      return (await res.json()) as T;
    } catch (err) {
      console.warn(`[EleuthiaFetch] Failed ${baseUrl}${apiPath}:`, err);
    }
  }
  return null;
}

export function isValidHttpUrl(url: unknown): url is string {
  if (typeof url !== "string" || !url.trim()) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function truncateText(text: string | undefined | null, maxLength: number): string {
  if (!text) return "";
  const str = String(text).replace(/\s+/g, " ").trim();
  if (str.length <= maxLength) return str;
  return `${str.slice(0, Math.max(0, maxLength - 3))}...`;
}
