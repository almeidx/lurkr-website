import type { Snowflake } from "@/utils/snowflake.ts";

export const DISCORD_CDN_ORIGIN = "https://cdn.discordapp.com";

export function emojiImage(emojiId: Snowflake, animated: boolean) {
	return `${DISCORD_CDN_ORIGIN}/emojis/${emojiId}.${animated ? "gif" : "png"}`;
}

export function guildIcon(guildId: Snowflake, hash: string | null, { format = "png", size = 128 }: ImageOptions = {}) {
	if (!hash) return null;
	return `${DISCORD_CDN_ORIGIN}/icons/${guildId}/${hash}.${format}?size=${size}`;
}

export function userAvatar(userId: Snowflake, hash: string | null, { format = "png", size = 128 }: ImageOptions = {}) {
	if (!hash) return null;
	return `${DISCORD_CDN_ORIGIN}/avatars/${userId}/${hash}.${format}?size=${size}`;
}

/** The avatar Discord shows for a user who has not set one. */
export function defaultUserAvatar(userId: Snowflake, discriminator = "0") {
	// Discord picks it by the discriminator of a user who still has one, and by the ID of everyone else
	const index = discriminator === "0" ? Number((BigInt(userId) >> 22n) % 6n) : Number(discriminator) % 5;
	return `${DISCORD_CDN_ORIGIN}/embed/avatars/${index}.png`;
}

interface ImageOptions {
	format?: "gif" | "jpg" | "png" | "webp";
	size?: 1_024 | 2_048 | 4_096 | 16 | 32 | 64 | 128 | 256 | 512;
}
