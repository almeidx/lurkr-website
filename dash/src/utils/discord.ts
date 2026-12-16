import type { Snowflake } from "@/utils/snowflake.ts";

// Discord's entities, as Lurkr's API sends them

export interface Channel {
	id: Snowflake;
	name: string;
	parentId: Snowflake | null;
	type: ChannelType;
}

export interface Emoji {
	animated: boolean;
	id: Snowflake;
	name: string;
}

export interface Role {
	color: number;
	id: Snowflake;
	name: string;
	position: number;
}

// oxlint-disable-next-line sort-keys -- ordered by value
export const ChannelType = {
	GuildText: 0,
	GuildVoice: 2,
	GuildCategory: 4,
	GuildAnnouncement: 5,
	GuildForum: 15,
} as const;

export type ChannelType = (typeof ChannelType)[keyof typeof ChannelType];
