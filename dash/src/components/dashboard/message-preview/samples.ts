import type { User } from "@/lib/auth.ts";
import type { Guild } from "@/lib/guild.ts";

export type SampleUser = Pick<User, "avatar" | "discriminator" | "globalName" | "id" | "username">;

const CDN = "https://cdn.discordapp.com";

// Who the preview is about when the signed-in user is not known: the examples of the placeholders
const EXAMPLE_USER: SampleUser = {
	avatar: null,
	discriminator: "0",
	globalName: "User",
	id: "1234567890123456789",
	username: "user",
};

export function mentionedUser(user: SampleUser | null) {
	const { globalName, id, username } = user ?? EXAMPLE_USER;
	return { id, name: globalName ?? username };
}

// What the bot fills the placeholders of a user with, the links as discord.js builds them
export function userSamples(user: SampleUser | null): Record<string, string> {
	const { avatar, discriminator, id, username } = user ?? EXAMPLE_USER;
	const hasDiscriminator = discriminator !== "0";
	// Discord picks the avatar of a user without one by ID, and by discriminator for the bots that still have one
	const defaultAvatar = hasDiscriminator ? Number(discriminator) % 5 : Number((BigInt(id) >> 22n) % 6n);

	return {
		"{user.avatar}": avatar ? cdnImage(`avatars/${id}`, avatar) : `${CDN}/embed/avatars/${defaultAvatar}.png`,
		"{user.discriminator}": discriminator,
		"{user.id}": id,
		"{user.tag}": hasDiscriminator ? `${username}#${discriminator}` : username,
		"{user.username}": username,
		"{user}": `<@${id}>`,
	};
}

export function guildSamples({ icon, id, name }: Pick<Guild, "icon" | "id" | "name">): Record<string, string> {
	return {
		"{guild.icon}": icon ? cdnImage(`icons/${id}`, icon) : "",
		"{guild.id}": id,
		"{guild.name}": name,
		"{guild}": name,
	};
}

function cdnImage(path: string, hash: string) {
	return `${CDN}/${path}/${hash}.webp${hash.startsWith("a_") ? "?animated=true" : ""}`;
}
