import {
	array,
	boolean,
	enum_,
	forward,
	integer,
	literal,
	maxLength,
	maxValue,
	minLength,
	minValue,
	number,
	object,
	partialCheck,
	pipe,
	rawCheck,
	string,
	transform,
	union,
} from "valibot";
import {
	AutoResetLevels,
	type GuildSettings,
	LeaderboardVisibility,
	XpAnnouncementChannelType,
	XpChannelMode,
} from "@/modules/dashboard/api-types.ts";
import {
	MAX_XP_ANNOUNCE_LEVEL,
	MAX_XP_ANNOUNCE_LEVELS,
	MAX_XP_ANNOUNCE_MINIMUM_LEVEL,
	MAX_XP_ANNOUNCE_MULTIPLE_OF,
	MAX_XP_DISALLOWED_PREFIX_LENGTH,
	MAX_XP_MESSAGE_LENGTH,
	MIN_XP_ANNOUNCE_LEVEL,
	MIN_XP_ANNOUNCE_MINIMUM_LEVEL,
	MIN_XP_ANNOUNCE_MULTIPLE_OF,
	MIN_XP_MESSAGE_LENGTH,
	MIN_XP_ROLE_REWARD_LEVEL,
} from "@/modules/dashboard/leveling/limits.ts";
import { limitFor } from "@/modules/dashboard/limits.ts";
import { type EmbedValues, embedValues, embedValuesSchema } from "@/modules/dashboard/messages/embed/embed-values.ts";
import { vanitySchema } from "@/modules/leaderboard/vanity.ts";
import { DEFAULT_ACCENT_COLOR } from "@/modules/profile/rank-card.ts";
import {
	MAX_XP_GAIN_INTERVAL,
	MAX_XP_PER_MESSAGE,
	MIN_XP_GAIN_INTERVAL,
	MIN_XP_PER_MESSAGE,
} from "@/modules/xp/limits.ts";
import { MAX_LEVEL, xpCurveError } from "@/modules/xp/xp-curve.ts";
import {
	coerceToInt,
	emptyStringToNull,
	hexColor,
	requiredSnowflake,
	snowflake,
	snowflakeList,
	uniqueBy,
} from "@/utils/schemas.ts";
import type { Snowflake } from "@/utils/snowflake.ts";

export interface LevelingValues {
	/** A `#rrggbb` hex. */
	accentColour: string;
	autoResetLevelsBan: boolean;
	autoResetLevelsLeave: boolean;
	leaderboardVisibility: LeaderboardVisibility;
	levels: boolean;
	noRoleRewardRoles: Snowflake[];
	noTopXpRoles: Snowflake[];
	noXpRoles: Snowflake[];
	syncRoleRewardsOnJoin: boolean;
	topXpRole: Snowflake | null;
	/** `""` for none. */
	vanity: string;
	/** Kept while another channel type is picked, to come back with Custom; saved only with Custom. */
	xpAnnounceChannel: Snowflake | null;
	xpAnnounceChannelType: XpAnnouncementChannelType;
	xpAnnounceLevels: string[];
	/** `""` for none. */
	xpAnnounceMinimumLevel: string;
	/** `""` for none. */
	xpAnnounceMultipleOf: string;
	xpAnnounceOnlyXpRoles: boolean;
	xpChannelMode: XpChannelMode;
	xpChannels: Snowflake[];
	xpCurve: number[];
	xpDisallowedPrefixes: string[];
	xpFromCommands: boolean;
	/** Milliseconds. */
	xpGainInterval: number;
	xpInThreads: boolean;
	/** `""` for none. */
	xpMessage: string;
	xpMessageEmbed: EmbedValues;
	xpPerMessageMax: string;
	xpPerMessageMin: string;
	xpRoleRewards: RoleRewardValues[];
}

export interface RoleRewardValues {
	id: string;
	/** As typed, `""` until it is. */
	level: string;
	roleIds: Snowflake[];
	stack: boolean;
}

/**
 * The form's values for `settings`. On an age-restricted (`nsfw`) server a public leaderboard reads as members-only,
 * the most open visibility it can have.
 */
export function levelingValues(settings: GuildSettings, nsfw: boolean): LevelingValues {
	return {
		accentColour: settings.accentColour ?? DEFAULT_ACCENT_COLOR,
		autoResetLevelsBan:
			settings.autoResetLevels === AutoResetLevels.Ban || settings.autoResetLevels === AutoResetLevels.BanAndLeave,
		autoResetLevelsLeave:
			settings.autoResetLevels === AutoResetLevels.Leave || settings.autoResetLevels === AutoResetLevels.BanAndLeave,
		leaderboardVisibility:
			nsfw && settings.leaderboardVisibility === LeaderboardVisibility.Public
				? LeaderboardVisibility.MembersOnly
				: settings.leaderboardVisibility,
		levels: settings.levels,
		noRoleRewardRoles: settings.noRoleRewardRoles,
		noTopXpRoles: settings.noTopXpRoles,
		noXpRoles: settings.noXpRoles,
		syncRoleRewardsOnJoin: settings.syncRoleRewardsOnJoin,
		topXpRole: settings.topXpRole,
		vanity: settings.vanity ?? "",
		xpAnnounceChannel: settings.xpAnnounceChannel,
		xpAnnounceChannelType: settings.xpAnnounceChannelType,
		xpAnnounceLevels: settings.xpAnnounceLevels.map(String),
		// 0 is the API default but not an allowed input, so it shows as empty
		xpAnnounceMinimumLevel: settings.xpAnnounceMinimumLevel === 0 ? "" : String(settings.xpAnnounceMinimumLevel),
		xpAnnounceMultipleOf: settings.xpAnnounceMultipleOf === null ? "" : String(settings.xpAnnounceMultipleOf),
		xpAnnounceOnlyXpRoles: settings.xpAnnounceOnlyXpRoles,
		xpChannelMode: settings.xpChannelMode,
		xpChannels: settings.xpChannels,
		xpCurve: settings.xpCurve,
		xpDisallowedPrefixes: settings.xpDisallowedPrefixes,
		xpFromCommands: settings.xpFromCommands,
		xpGainInterval: settings.xpGainInterval,
		xpInThreads: settings.xpInThreads,
		xpMessage: settings.xpMessage ?? "",
		xpMessageEmbed: embedValues(settings.xpMessageEmbed),
		xpPerMessageMax: String(settings.xpPerMessageMax),
		xpPerMessageMin: String(settings.xpPerMessageMin),
		xpRoleRewards: settings.xpRoleRewards.map((roleReward) => ({ ...roleReward, level: String(roleReward.level) })),
	};
}

const xpPerMessage = pipe(coerceToInt, minValue(MIN_XP_PER_MESSAGE), maxValue(MAX_XP_PER_MESSAGE));

export function levelingSchema(premium: boolean) {
	return pipe(
		object({
			accentColour: hexColor(),
			autoResetLevelsBan: boolean(),
			autoResetLevelsLeave: boolean(),
			leaderboardVisibility: enum_(LeaderboardVisibility),
			levels: boolean(),
			noRoleRewardRoles: snowflakeList(limitFor("noRoleRewardRoles", premium)),
			noTopXpRoles: snowflakeList(limitFor("noTopXpRoles", premium)),
			noXpRoles: snowflakeList(limitFor("noXpRoles", premium)),
			syncRoleRewardsOnJoin: boolean(),
			topXpRole: snowflake,
			vanity: union([emptyStringToNull, vanitySchema]),
			xpAnnounceChannel: snowflake,
			xpAnnounceChannelType: enum_(XpAnnouncementChannelType),
			xpAnnounceLevels: pipe(
				array(pipe(coerceToInt, minValue(MIN_XP_ANNOUNCE_LEVEL), maxValue(MAX_XP_ANNOUNCE_LEVEL))),
				maxLength(MAX_XP_ANNOUNCE_LEVELS),
			),
			xpAnnounceMinimumLevel: union([
				pipe(
					literal(""),
					transform(() => 0),
				),
				pipe(coerceToInt, minValue(MIN_XP_ANNOUNCE_MINIMUM_LEVEL), maxValue(MAX_XP_ANNOUNCE_MINIMUM_LEVEL)),
			]),
			xpAnnounceMultipleOf: union([
				emptyStringToNull,
				pipe(coerceToInt, minValue(MIN_XP_ANNOUNCE_MULTIPLE_OF), maxValue(MAX_XP_ANNOUNCE_MULTIPLE_OF)),
			]),
			xpAnnounceOnlyXpRoles: boolean(),
			xpChannelMode: enum_(XpChannelMode),
			xpChannels: snowflakeList(limitFor("xpChannels", premium)),
			xpCurve: pipe(
				array(number()),
				rawCheck(({ addIssue, dataset }) => {
					const error = dataset.typed ? xpCurveError(dataset.value) : null;
					if (error) {
						addIssue({ message: error });
					}
				}),
			),
			xpDisallowedPrefixes: pipe(
				array(pipe(string(), maxLength(MAX_XP_DISALLOWED_PREFIX_LENGTH))),
				maxLength(limitFor("xpDisallowedPrefixes", premium)),
			),
			xpFromCommands: boolean(),
			xpGainInterval: pipe(number(), integer(), minValue(MIN_XP_GAIN_INTERVAL), maxValue(MAX_XP_GAIN_INTERVAL)),
			xpInThreads: boolean(),
			xpMessage: union([
				emptyStringToNull,
				pipe(string(), minLength(MIN_XP_MESSAGE_LENGTH), maxLength(MAX_XP_MESSAGE_LENGTH)),
			]),
			xpMessageEmbed: embedValuesSchema,
			xpPerMessageMax: xpPerMessage,
			xpPerMessageMin: xpPerMessage,
			xpRoleRewards: pipe(
				array(
					object({
						id: string(),
						level: pipe(coerceToInt, minValue(MIN_XP_ROLE_REWARD_LEVEL), maxValue(MAX_LEVEL)),
						roleIds: pipe(
							array(requiredSnowflake),
							minLength(1, "Pick at least one role"),
							maxLength(limitFor("xpRoleRewardRoles", premium)),
						),
						stack: boolean(),
					}),
				),
				maxLength(limitFor("xpRoleRewards", premium)),
				uniqueBy("level", "Another role reward is for this level"),
				transform((roleRewards) => roleRewards.toSorted((a, b) => a.level - b.level)),
			),
		}),
		// Partial checks run once the fields they read are valid, whatever the rest of the form holds
		forward(
			partialCheck(
				[["xpAnnounceChannel"], ["xpAnnounceChannelType"]],
				({ xpAnnounceChannel, xpAnnounceChannelType }) =>
					xpAnnounceChannelType !== XpAnnouncementChannelType.Custom || xpAnnounceChannel !== null,
				"Missing Level Up Message Announcement channel",
			),
			["xpAnnounceChannel"],
		),
		forward(
			partialCheck(
				[["xpPerMessageMax"], ["xpPerMessageMin"]],
				({ xpPerMessageMax, xpPerMessageMin }) => xpPerMessageMin <= xpPerMessageMax,
				"Minimum XP per message must be less than or equal to maximum XP per message",
			),
			["xpPerMessageMin"],
		),
		transform(({ autoResetLevelsBan, autoResetLevelsLeave, xpAnnounceChannel, ...settings }) => ({
			...settings,
			autoResetLevels: autoResetLevels(autoResetLevelsLeave, autoResetLevelsBan),
			xpAnnounceChannel: settings.xpAnnounceChannelType === XpAnnouncementChannelType.Custom ? xpAnnounceChannel : null,
		})),
	);
}

function autoResetLevels(leave: boolean, ban: boolean) {
	if (leave && ban) {
		return AutoResetLevels.BanAndLeave;
	}

	if (leave) {
		return AutoResetLevels.Leave;
	}

	if (ban) {
		return AutoResetLevels.Ban;
	}

	return AutoResetLevels.None;
}
