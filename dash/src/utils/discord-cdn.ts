export function emojiImage(emojiId: Snowflake, animated: boolean) {
	return `https://cdn.discordapp.com/emojis/${emojiId}.${animated ? "gif" : "png"}`;
}

export function guildIcon(guildId: Snowflake, hash: string | null, { format = "png", size = 128 }: ImageOptions = {}) {
	if (!hash) return null;
	return `https://cdn.discordapp.com/icons/${guildId}/${hash}.${format}?size=${size}`;
}

export function userAvatar(userId: Snowflake, hash: string | null, { format = "png", size = 128 }: ImageOptions = {}) {
	if (!hash) return null;
	return `https://cdn.discordapp.com/avatars/${userId}/${hash}.${format}?size=${size}`;
}

/** The avatar Discord shows for a user who has not set one. */
export function defaultUserAvatar(userId: Snowflake, discriminator = "0") {
	// Discord picks it by the discriminator of a user who still has one, and by the ID of everyone else
	const index = discriminator === "0" ? Number((BigInt(userId) >> 22n) % 6n) : Number(discriminator) % 5;
	return `https://cdn.discordapp.com/embed/avatars/${index}.png`;
}

export type Snowflake = string;

interface ImageOptions {
	format?: "gif" | "jpg" | "png" | "webp";
	size?: 1_024 | 2_048 | 4_096 | 16 | 32 | 64 | 128 | 256 | 512;
}
