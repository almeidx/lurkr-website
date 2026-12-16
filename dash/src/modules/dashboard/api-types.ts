import type { UserFlags } from "@/modules/dashboard/roles/user-flags.ts";
import type { Snowflake } from "@/utils/discord-cdn.ts";

export const LevelingImportBot = {
	Amari: "Amari",
	Mee6: "Mee6",
	Polaris: "Polaris",
} as const;

export type LevelingImportBot = (typeof LevelingImportBot)[keyof typeof LevelingImportBot];

export const LevelingImportError = {
	CancelledByJob: "CancelledByJob",
	Exception: "Exception",
	LeaderboardEmpty: "LeaderboardEmpty",
	LeaderboardNotFound: "LeaderboardNotFound",
	NonJSONResponse: "NonJSONResponse",
	PrivateLeaderboard: "PrivateLeaderboard",
	RateLimited: "RateLimited",
	SchemaMismatch: "SchemaMismatch",
} as const;

export type LevelingImportError = (typeof LevelingImportError)[keyof typeof LevelingImportError];

export interface Guild {
	channels: Channel[];
	emojis: Emoji[];
	icon: string | null;
	id: Snowflake;
	/**
	 * Roles made unmentionable by the mention cooldown, which stay that way if taken off it. May include roles that
	 * are not in `roles`.
	 */
	mentionedRoleIds: Snowflake[];
	name: string;
	nsfw: boolean;
	premium: boolean;
	roles: Role[];
}

export interface GuildMetadata {
	readonly id: Snowflake;
	readonly icon: string | null;
	readonly name: string;
	readonly premium: boolean;
}

export type ActionResult = { readonly ok: true } | { readonly error: string; readonly ok: false };

export type SaveResult =
	| {
			readonly ok: true;
			/** Roles the save took off the mention cooldown while unmentionable, which stay that way. */
			readonly untrackedMentionedRoleIds: Snowflake[];
	  }
	| { readonly error: string; readonly ok: false };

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

export interface Embed {
	title?: string;
	description?: string;
	color?: number;
	footer?: {
		text: string;
		icon_url?: string;
	};
	author?: {
		name: string;
		icon_url?: string;
		url?: string;
	};
	image?: {
		url: string;
	};
	thumbnail?: {
		url: string;
	};
	fields?: {
		name: string;
		value: string;
		inline?: boolean;
	}[];
	url?: string;
}

export interface GuildSettings {
	accentColour: string | null;
	autoPublishChannels: string[];
	autoResetLevels: AutoResetLevels;
	autoRole: Snowflake[];
	autoRoleFlags: AutoRoleFlag[];
	autoRoleTimeout: number | null;
	emojiList: boolean;
	emojiListChannel: Snowflake | null;
	id: Snowflake;
	leaderboardVisibility: LeaderboardVisibility;
	levels: boolean;
	mentionCooldown: number | null;
	mentionCooldownRoles: Snowflake[];
	milestonesChannel: Snowflake | null;
	milestonesInterval: number;
	milestonesMessage: string | null;
	milestonesRoles: Snowflake[];
	noRoleRewardRoles: Snowflake[];
	noTopXpRoles: Snowflake[];
	noXpRoles: Snowflake[];
	prioritiseMultiplierRoleHierarchy: boolean;
	storeCounts: boolean;
	storeMilestones: boolean;
	topXpRole: Snowflake | null;
	vanity: string | null;
	voteBoostedXp: boolean;
	xpAnnounceChannel: Snowflake | null;
	xpAnnounceChannelType: XpAnnouncementChannelType;
	xpAnnounceLevels: number[];
	xpAnnounceMinimumLevel: number;
	xpAnnounceMultipleOf: number | null;
	xpAnnounceOnlyXpRoles: boolean;
	xpChannelMode: XpChannelMode;
	xpChannels: Snowflake[];
	xpCurve: number[];
	xpDisallowedPrefixes: string[];
	xpFromCommands: boolean;
	xpGainInterval: number;
	xpGlobalMultiplier: number;
	xpInThreads: boolean;
	xpMessage: string | null;
	xpPerMessageMin: number;
	xpPerMessageMax: number;
	xpMessageEmbed: Embed | null;
	xpMultipliers: XpMultiplier[];
	xpRoleRewards: XpRoleReward[];
	syncRoleRewardsOnJoin: boolean;
}

export const XpAnnouncementChannelType = {
	Custom: "Custom",
	Direct: "Direct",
	None: "None",
	SameChannel: "SameChannel",
} as const;

export type XpAnnouncementChannelType = (typeof XpAnnouncementChannelType)[keyof typeof XpAnnouncementChannelType];

export const XpChannelMode = {
	Blacklist: "Blacklist",
	Whitelist: "Whitelist",
} as const;

export type XpChannelMode = (typeof XpChannelMode)[keyof typeof XpChannelMode];

export const AutoResetLevels = {
	Ban: "Ban",
	BanAndLeave: "BanAndLeave",
	Leave: "Leave",
	None: "None",
} as const;

export type AutoResetLevels = (typeof AutoResetLevels)[keyof typeof AutoResetLevels];

export const XpMultiplierType = {
	Channel: "Channel",
	Role: "Role",
} as const;

export type XpMultiplierType = (typeof XpMultiplierType)[keyof typeof XpMultiplierType];

// oxlint-disable-next-line sort-keys -- ordered by value
export const ChannelType = {
	GuildText: 0,
	GuildVoice: 2,
	GuildCategory: 4,
	GuildAnnouncement: 5,
	GuildForum: 15,
} as const;

export type ChannelType = (typeof ChannelType)[keyof typeof ChannelType];

export const LeaderboardVisibility = {
	ManagersOnly: "ManagersOnly",
	MembersOnly: "MembersOnly",
	Public: "Public",
} as const;

export type LeaderboardVisibility = (typeof LeaderboardVisibility)[keyof typeof LeaderboardVisibility];

export interface AutoRoleFlag {
	flagId: UserFlags;
	id: string;
	roleIds: string[];
}

export interface XpMultiplier {
	id: string;
	multiplier: number;
	targets: Snowflake[];
	type: XpMultiplierType;
}

export interface XpRoleReward {
	id: string;
	level: number;
	roleIds: Snowflake[];
	stack: boolean;
}

export interface UserGuildInfo {
	botIn: boolean;
	icon: string | null;
	id: Snowflake;
	name: string;
}

export const ApiKeyPermission = {
	Read: "Read",
	Write: "Write",
} as const;

export type ApiKeyPermission = (typeof ApiKeyPermission)[keyof typeof ApiKeyPermission];
