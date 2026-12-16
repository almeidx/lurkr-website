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

interface ImageOptions {
	format?: "gif" | "jpg" | "png" | "webp";
	size?: 1_024 | 2_048 | 4_096 | 16 | 32 | 64 | 128 | 256 | 512;
}
