import { type QueryClient, queryOptions } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";
import { isHTTPError } from "ky";
import { integer, is, maxValue, minValue, number, parse, pipe } from "valibot";
import { type ActionResult, refusalAsData } from "@/lib/action-result.ts";
import { api, signedInOrNull } from "@/lib/api.ts";
import { cachedPublicGet } from "@/lib/public-cache.ts";
import type {
	GetLevelsResponse,
	GetMyMonthlyProgressResponse,
	LeaderboardGuild,
	LevelsGuildMetadataResponse,
	UpdatedLevel,
} from "@/modules/leaderboard/api-types.ts";
import { leaderboardHead } from "@/modules/leaderboard/head.ts";
import { NSFW_CONSENT_ACK, NSFW_CONSENT_COOKIE } from "@/modules/leaderboard/nsfw-consent.ts";
import { LEADERBOARD_MAX_PAGE } from "@/modules/leaderboard/search.ts";
import { vanitySchema } from "@/modules/leaderboard/vanity.ts";
import { userGuildsKey } from "@/modules/session/api.ts";
import { MAX_XP } from "@/modules/xp/xp-curve.ts";
import { requiredSnowflake } from "@/utils/schemas.ts";
import { searchPage } from "@/utils/search-params.ts";
import { isSnowflake } from "@/utils/snowflake.ts";

/**
 * Whether `entry`, the route param of a leaderboard, is a guild id or a vanity name.
 *
 * Vanity names are stored in lowercase, but a mixed-case link is left for the API to resolve as before.
 */
export function isLeaderboardEntry(entry: string) {
	return is(vanitySchema, entry.toLowerCase()) || isSnowflake(entry);
}

/**
 * The API path of the leaderboard of `entry`, or a 404 for an entry that is neither a guild id nor a vanity name. Every
 * request for a leaderboard builds its path from this: the param is attacker-controlled and the request carries
 * credentials.
 */
function leaderboardEndpoint(entry: string) {
	if (!isLeaderboardEntry(entry)) {
		throw notFound();
	}

	return `levels/${entry}`;
}

// Every leaderboard: each is keyed by what its URL names it by, its guild's id or its vanity
const LEADERBOARDS_KEY = ["levels"] as const;

/**
 * Loads every leaderboard on screen again, after a change to one. A leaderboard is keyed by its vanity or by its id, so
 * a change to a guild's can't tell which keys hold it.
 */
export async function invalidateLeaderboards(queryClient: QueryClient) {
	await queryClient.invalidateQueries({ queryKey: LEADERBOARDS_KEY });
}

export const LeaderboardView = {
	AccessDenied: "AccessDenied",
	Leaderboard: "Leaderboard",
	Moved: "Moved",
	NsfwConsent: "NsfwConsent",
	SignInRequired: "SignInRequired",
} as const;

async function fetchLeaderboard(endpoint: string, page: number) {
	try {
		return await api.get(endpoint, { searchParams: { page } }).json<GetLevelsResponse>();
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

async function getLevelsMetadata(endpoint: string) {
	const key = process.env.LEVELS_METADATA_KEY;
	if (!key) {
		console.warn("Missing LEVELS_METADATA_KEY environment variable. Leaderboard metadata will not be available.");
		return null;
	}

	try {
		return await cachedPublicGet<LevelsGuildMetadataResponse>(`${endpoint}/metadata`, 6 * 60 * 60, {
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

const getLeaderboard = createServerFn()
	.validator((data: { entry: string; page: number }) => ({
		entry: data.entry,
		page: parse(searchPage(LEADERBOARD_MAX_PAGE), data.page) ?? 1,
	}))
	.handler(async ({ data: { entry, page } }) => {
		const endpoint = leaderboardEndpoint(entry);
		const [leaderboard, metadata] = await Promise.all([fetchLeaderboard(endpoint, page), getLevelsMetadata(endpoint)]);

		if (typeof leaderboard === "number") {
			const head = leaderboardHead(metadata, { canonicalEntry: entry, indexable: false, page });

			return leaderboard === 401
				? { head, view: LeaderboardView.SignInRequired }
				: { head, view: LeaderboardView.AccessDenied };
		}

		const { guild, vanity } = leaderboard;

		if (isSnowflake(entry) && vanity) {
			return { vanity, view: LeaderboardView.Moved };
		}

		const head = leaderboardHead(metadata, { canonicalEntry: vanity ?? entry, indexable: !guild.nsfw, page });

		if (guild.nsfw && getCookie(NSFW_CONSENT_COOKIE) !== NSFW_CONSENT_ACK) {
			return { guildName: guild.name, head, view: LeaderboardView.NsfwConsent };
		}

		return { head, leaderboard, view: LeaderboardView.Leaderboard };
	});

/**
 * A page of the leaderboard of `entry`, a guild's id or its vanity, as the signed-in user may see it: what it shows
 * depends on their access and on their consent to an age-restricted one. A change to either is followed by
 * `invalidateLeaderboards`.
 */
export function leaderboardQueryOptions(entry: string, page: number) {
	return queryOptions({
		queryFn: async () => getLeaderboard({ data: { entry, page } }),
		queryKey: [...LEADERBOARDS_KEY, entry, page] as const,
	});
}

const getMonthlyProgress = createServerFn()
	.validator((entry: string) => entry)
	.handler(async ({ data: entry }) => {
		const endpoint = leaderboardEndpoint(entry);
		const [days, metadata] = await Promise.all([
			signedInOrNull(api.get(`${endpoint}/users/@me/monthly-progress`).json<GetMyMonthlyProgressResponse>()),
			getLevelsMetadata(endpoint),
		]);

		return days && { days, guildName: metadata?.name ?? null };
	});

/**
 * The signed-in user's messages in a server over the last month, or `null` without a user. The server's name is `null`
 * when it could not be loaded.
 */
export function monthlyProgressQueryOptions(entry: string) {
	return queryOptions({
		queryFn: async () => getMonthlyProgress({ data: entry }),
		queryKey: [...LEADERBOARDS_KEY, entry, "me"] as const,
	});
}

const getLevelingGuilds = createServerFn().handler(async () =>
	signedInOrNull(api.get("users/@me/guilds/leveling-enabled").json<LeaderboardGuild[]>()),
);

/** The servers with leveling on that the signed-in user is in, or `null` without a user. */
export function levelingGuildsQueryOptions() {
	return queryOptions({
		queryFn: async () => getLevelingGuilds(),
		queryKey: [...userGuildsKey(), "leveling-enabled"] as const,
	});
}

// Both writes to a member are server functions because the API's production routes for them don't read the token cookie,
// only the header the server sends it in. Its other environments do, so a request from the browser works there.

const xpSchema = pipe(number(), integer(), minValue(0), maxValue(MAX_XP));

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
