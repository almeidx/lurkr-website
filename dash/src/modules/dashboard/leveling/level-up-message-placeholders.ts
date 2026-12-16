import type { MessagePlaceholder } from "@/modules/dashboard/messages/message-tokens.ts";

// Every variable the bot replaces in the level up message and in its embed: the keys of `XP_MESSAGE_TEMPLATE`
export const levelUpMessagePlaceholders = [
	{ description: "A mention of the user", example: "@user", name: "{user}" },
	{ description: "The link to the user's profile picture", example: "image url", name: "{user.avatar}" },
	{ description: "The user's discriminator", example: "0, or 0001 for a bot", name: "{user.discriminator}" },
	{ description: "The user's ID", example: "1234567890123456789", name: "{user.id}" },
	{ description: "The user's tag", example: "user, or user#0001 for a bot", name: "{user.tag}" },
	{ description: "The user's username", example: "user", name: "{user.username}" },
	{ description: "The new level", example: "5", name: "{level}" },
	{ description: "The user's total XP", example: "30,183", name: "{xp}" },
	{ description: "The names of the role rewards gained", example: "Level 1, Level 2", name: "{roleRewardNames}" },
	{ description: "The names of the role rewards gained", example: "Level 1, Level 2", name: "{roleRewards}" },
	{ description: "Mentions of the role rewards gained", example: "@Level 1, @Level 2", name: "{roleRewardMentions}" },
	{ description: "The server's name", example: "Server name", name: "{guild}" },
	{ description: "The link to the server's icon", example: "image url, or nothing", name: "{guild.icon}" },
	{ description: "The server's ID", example: "1234567890123456789", name: "{guild.id}" },
	{ description: "The server's name", example: "Server name", name: "{guild.name}" },
] satisfies MessagePlaceholder[];
