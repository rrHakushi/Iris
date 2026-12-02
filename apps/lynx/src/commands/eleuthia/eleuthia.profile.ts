import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChatInputCommandInteraction,
  EmbedBuilder,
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

interface UserProfileFields {
  displayName?: string;
  pronouns?: string;
  statusText?: string;
  bio?: string;
  avatarUrl?: string | null;
  bannerUrl?: string | null;
  accentColor?: string | null;
  socialLinks?: Array<{ platform?: string; url?: string; label?: string }>;
  pinnedSpotlight?: {
    title?: string;
    subtitle?: string;
    mediaType?: string;
    mediaId?: number;
    customNote?: string;
    imageUrl?: string;
    link?: string;
  } | null;
  birthday?: string | null;
  showBirthdayYear?: boolean;
  country?: string | null;
  region?: string | null;
  location?: string | null;
  timezone?: string | null;
  website?: string | null;
  privacy?: {
    showBirthday?: string;
    showLocation?: string;
  };
}

interface ElysiaUserProfileResponse {
  user?: {
    id: string;
    username: string;
    createdAt?: string;
    customization?: {
      profile?: UserProfileFields;
    } & UserProfileFields;
  };
}

function parseHexColor(hex: unknown): number {
  if (typeof hex !== "string") return 0x5865f2;
  const cleaned = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return 0x5865f2;
  return parseInt(cleaned, 16);
}

function formatBirthday(
  birthday: string,
  showYear: boolean | undefined,
): string {
  const parsed = new Date(birthday);
  if (Number.isNaN(parsed.getTime())) return birthday;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(showYear !== false ? { year: "numeric" } : {}),
  });
}

export default class EleuthiaProfileSubCommand extends SubCommand {
  constructor() {
    super(client, {
      name: "eleuthia.profile",
      enabled: true,
      docs: `### Summary
View a user's Eleuthia profile (avatar, banner, bio, status, pronouns, spotlight, location, and links).

### Usage
\`/eleuthia profile [user]\``,
    });
  }

  public async slashCommandExecute(
    interaction: ChatInputCommandInteraction,
  ): Promise<void> {
    const target = await resolveEleuthiaTarget(interaction);
    if (!target) return;

    await interaction.deferReply();

    const apiData = await fetchElysiaJson<ElysiaUserProfileResponse>(
      `/eleuthia/users/${encodeURIComponent(target.eleuthiaUserId)}`,
    );

    const rawCustom =
      apiData?.user?.customization ??
      (target.customization as
        | ({ profile?: UserProfileFields } & UserProfileFields)
        | null);

    const profile: UserProfileFields =
      rawCustom?.profile && typeof rawCustom.profile === "object"
        ? rawCustom.profile
        : (rawCustom ?? {});

    const displayName =
      typeof profile.displayName === "string" && profile.displayName.trim()
        ? profile.displayName.trim()
        : target.username;

    const webBase = getWebBaseUrl();
    const profileUrl = webBase
      ? `${webBase}/eleuthia/users/${target.eleuthiaUserId}`
      : null;

    const embed = new EmbedBuilder()
      .setColor(parseHexColor(profile.accentColor))
      .setTitle(
        truncateText(
          displayName !== target.username
            ? `${displayName} (@${target.username})`
            : target.username,
          256,
        ),
      )
      .setTimestamp()
      .setFooter({
        text: `Eleuthia Profile • Requested by ${interaction.user.username}`,
        iconURL: interaction.user.displayAvatarURL(),
      });

    if (profileUrl && isValidHttpUrl(profileUrl)) {
      embed.setURL(profileUrl);
    }

    const resolveMediaUrl = (raw: unknown): string | null => {
      if (typeof raw !== "string") return null;
      const trimmed = raw.trim();
      if (!trimmed) return null;
      if (trimmed.startsWith("/") && webBase) {
        const full = `${webBase}${trimmed}`;
        return isValidHttpUrl(full) ? full : null;
      }
      return isValidHttpUrl(trimmed) ? trimmed : null;
    };

    const avatarUrl = resolveMediaUrl(profile.avatarUrl);
    if (avatarUrl) {
      embed.setThumbnail(avatarUrl);
    }

    const bannerUrl = resolveMediaUrl(profile.bannerUrl);
    if (bannerUrl) {
      embed.setImage(bannerUrl);
    }

    const descParts: string[] = [];
    if (typeof profile.statusText === "string" && profile.statusText.trim()) {
      descParts.push(`**Status:** ${truncateText(profile.statusText, 200)}`);
    }
    if (typeof profile.bio === "string" && profile.bio.trim()) {
      descParts.push(truncateText(profile.bio, 1000));
    }
    if (descParts.length > 0) {
      embed.setDescription(descParts.join("\n\n"));
    }

    if (typeof profile.pronouns === "string" && profile.pronouns.trim()) {
      embed.addFields({
        name: "Pronouns",
        value: truncateText(profile.pronouns, 100),
        inline: true,
      });
    }

    const joinedUnix = Math.floor(target.createdAt.getTime() / 1000);
    if (!Number.isNaN(joinedUnix) && joinedUnix > 0) {
      embed.addFields({
        name: "Joined Eleuthia",
        value: `<t:${joinedUnix}:D> (<t:${joinedUnix}:R>)`,
        inline: true,
      });
    }

    if (
      profile.privacy?.showBirthday !== "private" &&
      typeof profile.birthday === "string" &&
      profile.birthday.trim()
    ) {
      embed.addFields({
        name: "Birthday",
        value: truncateText(
          formatBirthday(profile.birthday, profile.showBirthdayYear),
          100,
        ),
        inline: true,
      });
    }

    if (profile.privacy?.showLocation !== "private") {
      if (typeof profile.country === "string" && profile.country.trim()) {
        embed.addFields({
          name: "Country",
          value: truncateText(profile.country, 100),
          inline: true,
        });
      }
      if (typeof profile.region === "string" && profile.region.trim()) {
        embed.addFields({
          name: "Region",
          value: truncateText(profile.region, 100),
          inline: true,
        });
      }
      if (
        !profile.country &&
        !profile.region &&
        typeof profile.location === "string" &&
        profile.location.trim()
      ) {
        embed.addFields({
          name: "Location",
          value: truncateText(profile.location, 100),
          inline: true,
        });
      }
    }

    if (typeof profile.timezone === "string" && profile.timezone.trim()) {
      embed.addFields({
        name: "Timezone",
        value: truncateText(profile.timezone, 100),
        inline: true,
      });
    }

    if (isValidHttpUrl(profile.website)) {
      embed.addFields({
        name: "Website",
        value: `[${truncateText(profile.website.replace(/^https?:\/\//, ""), 60)}](${profile.website})`,
        inline: true,
      });
    }

    const spotlight = profile.pinnedSpotlight;
    if (spotlight?.title) {
      const spotlightUrl = resolveMediaUrl(spotlight.link);
      const spotTitle = spotlightUrl
        ? `**[${truncateText(spotlight.title, 120)}](${spotlightUrl})**`
        : `**${truncateText(spotlight.title, 120)}**`;
      embed.addFields({
        name: "Profile Spotlight",
        value: spotTitle,
        inline: false,
      });
    }

    const socialLinks = Array.isArray(profile.socialLinks)
      ? profile.socialLinks.filter((s) => isValidHttpUrl(s?.url))
      : [];
    if (socialLinks.length > 0) {
      const linksStr = socialLinks
        .slice(0, 8)
        .map((s) => {
          const label = s.label || s.platform || "Link";
          return `[${truncateText(label, 40)}](${s.url})`;
        })
        .join(" • ");
      embed.addFields({
        name: "External Links",
        value: truncateText(linksStr, 1024),
        inline: false,
      });
    }

    const components =
      profileUrl && isValidHttpUrl(profileUrl)
        ? [
            new ActionRowBuilder<ButtonBuilder>().addComponents(
              new ButtonBuilder()
                .setLabel("Open Profile")
                .setStyle(ButtonStyle.Link)
                .setURL(profileUrl),
            ),
          ]
        : [];

    await interaction.editReply({
      embeds: [embed],
      components,
    });
  }
}
