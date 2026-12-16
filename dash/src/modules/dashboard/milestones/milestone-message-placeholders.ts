import type { MessagePlaceholder } from "@/modules/dashboard/messages/message-tokens.ts";

// Every variable the bot replaces in the milestone message: the keys of `MILESTONE_MESSAGE_TEMPLATE`
export const milestoneMessagePlaceholders = [
	{ description: "A mention of the user", example: "@user", name: "{user}" },
	{ description: "The user's tag", example: "user, or user#0001 for a bot", name: "{user.tag}" },
	{ description: "The user's username", example: "user", name: "{user.username}" },
	{ description: "The user's discriminator", example: "0, or 0001 for a bot", name: "{user.discriminator}" },
	{ description: "The user's ID", example: "1234567890123456789", name: "{user.id}" },
	{ description: "The server's name", example: "Server name", name: "{guild}" },
	{ description: "The server's name", example: "Server name", name: "{guild.name}" },
	{ description: "The server's ID", example: "1234567890123456789", name: "{guild.id}" },
	{ description: "The number of members in the server", example: "10000", name: "{guild.memberCount}" },
	{
		description: "The number of members in the server, by its older name",
		example: "10000",
		name: "{guild.member_count}",
	},
	{ description: "The milestone reached", example: "10,000", name: "{milestone}" },
] satisfies MessagePlaceholder[];
