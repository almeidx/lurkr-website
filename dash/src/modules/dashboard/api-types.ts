import type { Channel, Emoji, Role } from "@/utils/discord.ts";
import type { Snowflake } from "@/utils/snowflake.ts";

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
	xpMultiplierMode: XpMultiplierMode;
	xpMultipliers: XpMultiplier[];
	xpRoleRewards: XpRoleReward[];
	syncRoleRewardsOnJoin: boolean;
}

/** The settings whose limits Premium raises. A guild without Premium gets only the free allowance of each. */
export const TIERED_SETTINGS = [
	"autoPublishChannels",
	"autoRole",
	"mentionCooldown",
	"milestonesRoles",
	"noRoleRewardRoles",
	"noTopXpRoles",
	"noXpRoles",
	"xpChannels",
	"xpDisallowedPrefixes",
	"xpMultipliers",
	"xpRoleRewards",
] as const satisfies readonly (keyof GuildSettings)[];

export type TieredSetting = (typeof TIERED_SETTINGS)[number];

/**
 * The stored values of the tiered settings past what a guild without Premium gets, which it does not see in its
 * settings: the items after the active ones, the mention cooldown above the free maximum (otherwise `null`), and the
 * role rewards and multipliers holding inactive values. Such a row whose id is not among the active rows is wholly
 * inactive; otherwise its `roleIds` or `targets` are only the active row's inactive ones. Empty for a premium guild.
 */
export type InactiveSettings = Pick<GuildSettings, TieredSetting>;

/** `GET /guilds/:guildId`. */
export interface GuildWithSettings {
	guild: Guild;
	inactive: InactiveSettings;
	settings: GuildSettings;
}

/**
 * The body of `PATCH /guilds/:guildId`. A tiered setting sent with another value than the guild sees replaces the
 * stored value whole, inactive values included. `inactive` holds, for a tiered setting not being changed, the inactive
 * values to keep: those left out are deleted.
 */
export type GuildSettingsPatch = Partial<GuildSettings> & { inactive?: Partial<InactiveSettings> };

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

/** How the global, channel and role multipliers that apply to a message become one. */
export const XpMultiplierMode = {
	Additive: "Additive",
	ChannelFirst: "ChannelFirst",
	Highest: "Highest",
	Multiplicative: "Multiplicative",
	OverrideGlobal: "OverrideGlobal",
	RoleFirst: "RoleFirst",
} as const;

export type XpMultiplierMode = (typeof XpMultiplierMode)[keyof typeof XpMultiplierMode];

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

// oxlint-disable-next-line sort-keys -- ordered by value
export const UserFlags = {
	Staff: 1,
	Partner: 2,
	Hypesquad: 4,
	BugHunterLevel1: 8,
	/**
	 * HypeSquad Bravery
	 */
	HypeSquadOnlineHouse1: 64,
	/**
	 * HypeSquad Brilliance
	 */
	HypeSquadOnlineHouse2: 128,
	/**
	 * HypeSquad Balance
	 */
	HypeSquadOnlineHouse3: 256,
	PremiumEarlySupporter: 512,
	BugHunterLevel2: 16_384,
	VerifiedDeveloper: 131_072,
	CertifiedModerator: 262_144,
	ActiveDeveloper: 4_194_304,
} as const;

export type UserFlags = (typeof UserFlags)[keyof typeof UserFlags];
