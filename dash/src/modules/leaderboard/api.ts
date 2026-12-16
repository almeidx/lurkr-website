import { queryOptions } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";
import { isHTTPError } from "ky";
import { integer, maxValue, minValue, number, parse, pipe } from "valibot";
import { type ActionResult, refusalAsData } from "@/lib/action-result.ts";
import { api, signedInOrNull } from "@/lib/api.ts";
import { cachedPublicGet } from "@/lib/public-cache.ts";
import { queryKeys } from "@/lib/query-keys.ts";
import type {
	GetLevelsResponse,
	GetMyMonthlyProgressResponse,
	LeaderboardGuild,
	Level,
} from "@/modules/leaderboard/api-types.ts";
import { ellipsis } from "@/modules/leaderboard/ellipsis.ts";
import { isLeaderboardEntry } from "@/modules/leaderboard/leaderboard-entry.ts";
import {
	LEADERBOARD_ENTRIES_PER_PAGE,
	LEADERBOARD_MAX_PAGE,
	leaderboardPath,
} from "@/modules/leaderboard/leaderboard-path.ts";
import { MAX_XP } from "@/modules/xp-curve/xp-curve.ts";
import { requiredSnowflake } from "@/utils/schemas.ts";
import { searchPage } from "@/utils/search-params.ts";
import { isSnowflake } from "@/utils/snowflake.ts";

/** The cookie an adult's consent to age-restricted leaderboards is kept in, and what it holds. */
export const NSFW_CONSENT_COOKIE = "nsfw-consent";
export const NSFW_CONSENT_ACK = "aye";

const MAX_WINDOW_TITLE_LENGTH = 60;

export const LeaderboardView = {
	AccessDenied: "AccessDenied",
	Leaderboard: "Leaderboard",
	Moved: "Moved",
	NsfwConsent: "NsfwConsent",
	SignInRequired: "SignInRequired",
} as const;

async function fetchLeaderboard(entry: string, page: number) {
	try {
		return await api.get(`levels/${entry}`, { searchParams: { page } }).json<GetLevelsResponse>();
	} catch (error) {
		if (isHTTPError(error)) {
			if (error.response.status === 401 || error.response.status === 403) {
				return error.response.status;
			}

			if (error.response.status === 404) {
				throw notFound();
			}
		}

		// Let the error boundary respond with a 5xx so crawlers retry instead of treating the page as gone.
		throw error;
	}
}

async function getLevelsMetadata(entry: string) {
	const key = process.env.LEVELS_METADATA_KEY;
	if (!key) {
		console.warn("Missing LEVELS_METADATA_KEY environment variable. Leaderboard metadata will not be available.");
		return null;
	}

	try {
		return await cachedPublicGet<LevelsGuildMetadataResponse>(`levels/${entry}/metadata`, 6 * 60 * 60, {
			"X-Internal-Key": key,
		});
	} catch (error) {
		// The page itself 404s for unknown guilds; for other failures the generic metadata is good enough.
		if (!isHTTPError(error) || error.response.status !== 404) {
			console.error("Failed to load leaderboard metadata", error);
		}

		return null;
	}
}

function describeLeaderboard(
	guild: LevelsGuildMetadataResponse | null,
	{ canonicalEntry, indexable, page }: { canonicalEntry: string; indexable: boolean; page: number },
): LeaderboardHead {
	const head = {
		canonical: leaderboardPath(canonicalEntry, page),
		description: "View the leveling leaderboard of a Discord server, including rewards and multipliers!",
		indexable,
		next: null,
		previous: null,
		title: "Leaderboard",
	};

	if (!guild) {
		return head;
	}

	const titleSuffix = " • Leaderboard";

	return {
		...head,
		description: `View the leveling leaderboard of ${guild.name}, including rewards and multipliers!`,
		next:
			page !== LEADERBOARD_MAX_PAGE && guild.approximateLevelsCount > page * LEADERBOARD_ENTRIES_PER_PAGE
				? leaderboardPath(canonicalEntry, page + 1)
				: null,
		previous: page === 1 ? null : leaderboardPath(canonicalEntry, page - 1),
		title: `${ellipsis(guild.name, MAX_WINDOW_TITLE_LENGTH - titleSuffix.length)}${titleSuffix}`,
	};
}

const getLeaderboard = createServerFn()
	.validator((data: { entry: string; page: number }) => ({
		entry: data.entry,
		page: parse(searchPage(LEADERBOARD_MAX_PAGE), data.page) ?? 1,
	}))
	.handler(async ({ data: { entry, page } }) => {
		if (!isLeaderboardEntry(entry)) {
			throw notFound();
		}

		const [leaderboard, metadata] = await Promise.all([fetchLeaderboard(entry, page), getLevelsMetadata(entry)]);

		if (typeof leaderboard === "number") {
			const head = describeLeaderboard(metadata, { canonicalEntry: entry, indexable: false, page });

			return leaderboard === 401
				? { head, view: LeaderboardView.SignInRequired }
				: { head, view: LeaderboardView.AccessDenied };
		}

		const { guild, vanity } = leaderboard;

		if (isSnowflake(entry) && vanity) {
			return { vanity, view: LeaderboardView.Moved };
		}

		const head = describeLeaderboard(metadata, { canonicalEntry: vanity ?? entry, indexable: !guild.nsfw, page });

		if (guild.nsfw && getCookie(NSFW_CONSENT_COOKIE) !== NSFW_CONSENT_ACK) {
			return { guildName: guild.name, head, view: LeaderboardView.NsfwConsent };
		}

		return { head, leaderboard, view: LeaderboardView.Leaderboard };
	});

/**
 * A page of the leaderboard of `entry`, a guild's id or its vanity, as the signed-in user may see it: what it shows
 * depends on their access and on their consent to an age-restricted one. It is keyed under `queryKeys.levels()`, which
 * a change to either invalidates.
 */
export function leaderboardQueryOptions(entry: string, page: number) {
	return queryOptions({
		queryFn: async () => getLeaderboard({ data: { entry, page } }),
		queryKey: [...queryKeys.levels(), entry, page] as const,
	});
}

const getMonthlyProgress = createServerFn()
	.validator((entry: string) => entry)
	.handler(async ({ data: entry }) => {
		if (!isLeaderboardEntry(entry)) {
			throw notFound();
		}

		return signedInOrNull(api.get(`levels/${entry}/users/@me/monthly-progress`).json<GetMyMonthlyProgressResponse>());
	});

/** The signed-in user's messages in a server over the last month, or `null` without a user. */
export function monthlyProgressQueryOptions(entry: string) {
	return queryOptions({
		queryFn: async () => getMonthlyProgress({ data: entry }),
		queryKey: [...queryKeys.levels(), entry, "me"] as const,
	});
}

const getLevelingGuilds = createServerFn().handler(async () =>
	signedInOrNull(api.get("users/@me/guilds/leveling-enabled").json<LeaderboardGuild[]>()),
);

/** The servers with leveling on that the signed-in user is in, or `null` without a user. */
export function levelingGuildsQueryOptions() {
	return queryOptions({
		queryFn: async () => getLevelingGuilds(),
		queryKey: [...queryKeys.currentUser(), "guilds", "leveling-enabled"] as const,
	});
}

const xpSchema = pipe(number(), integer(), minValue(0), maxValue(MAX_XP));

type UpdatedLevel = Pick<Level, "level" | "messageCount" | "xp">;

export const updateUserXp = createServerFn({ method: "POST" })
	.validator((data: { guildId: string; userId: string; xp: number }) => ({
		guildId: parse(requiredSnowflake, data.guildId),
		userId: parse(requiredSnowflake, data.userId),
		xp: parse(xpSchema, data.xp),
	}))
	.handler(async ({ data: { guildId, userId, xp } }): Promise<ActionResult<{ readonly level: UpdatedLevel }>> =>
		refusalAsData(
			`update user ${userId} XP in guild ${guildId}`,
			api
				.patch(`levels/${guildId}/users/${userId}`, { json: { xp } })
				.json<{ level: UpdatedLevel }>()
				.then(({ level }) => ({ level })),
		),
	);

export const resetUserLevel = createServerFn({ method: "POST" })
	.validator((data: { guildId: string; userId: string }) => ({
		guildId: parse(requiredSnowflake, data.guildId),
		userId: parse(requiredSnowflake, data.userId),
	}))
	.handler(async ({ data: { guildId, userId } }): Promise<ActionResult> =>
		refusalAsData(
			`reset user ${userId} level in guild ${guildId}`,
			api.delete(`levels/${guildId}/users/${userId}`).then(() => ({})),
		),
	);

/** What the head of a leaderboard's page is made from. `canonical`, `next` and `previous` are paths. */
export interface LeaderboardHead {
	readonly canonical: string;
	readonly description: string;
	readonly indexable: boolean;
	readonly next: string | null;
	readonly previous: string | null;
	readonly title: string;
}

interface LevelsGuildMetadataResponse {
	readonly name: string;
	readonly approximateLevelsCount: number;
}
