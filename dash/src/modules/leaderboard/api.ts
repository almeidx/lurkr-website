import { type QueryClient, queryOptions } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";
import Cookies from "js-cookie";
import { isHTTPError } from "ky";
import { integer, is, maxValue, minValue, number, object, parse, pipe } from "valibot";
import { type ActionResult, refusalAsData } from "@/lib/action-result.ts";
import { api, signedInOrNull } from "@/lib/api.ts";
import { pageHead } from "@/lib/head.ts";
import { cachedPublicGet } from "@/lib/public-cache.ts";
import { queryKeys } from "@/lib/query-keys.ts";
import { PUBLIC_URL } from "@/lib/site.ts";
import type {
	GetLevelsResponse,
	GetMyMonthlyProgressResponse,
	LeaderboardGuild,
	LevelsGuildMetadataResponse,
	UpdatedLevel,
} from "@/modules/leaderboard/api-types.ts";
import { vanitySchema } from "@/modules/leaderboard/vanity.ts";
import { MAX_XP } from "@/modules/xp-curve/xp-curve.ts";
import { requiredSnowflake } from "@/utils/schemas.ts";
import { searchPage } from "@/utils/search-params.ts";
import { isSnowflake } from "@/utils/snowflake.ts";

export const LEADERBOARD_ENTRIES_PER_PAGE = 100;
export const LEADERBOARD_MAX_PAGE = 100;

/** The search params of a leaderboard: its page, which is the first one when it is missing or invalid. */
export const leaderboardSearchSchema = object({ page: searchPage(LEADERBOARD_MAX_PAGE) });

/** The search params of a leaderboard's page, leaving the first one out of the URL. */
export function leaderboardSearch(page: number): { page?: number } {
	return { page: page === 1 ? undefined : page };
}

/** The address of a page of the leaderboard of `entry`, for the links of its head. */
function leaderboardUrl(entry: string, page: number) {
	const search = leaderboardSearch(page);

	return new URL(search.page ? `/levels/${entry}?page=${search.page}` : `/levels/${entry}`, PUBLIC_URL).href;
}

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

// The cookie an adult's consent to age-restricted leaderboards is kept in, and what it holds
const NSFW_CONSENT_COOKIE = "nsfw-consent";
const NSFW_CONSENT_ACK = "aye";
const NSFW_CONSENT_DAYS = 30;

/**
 * Keeps an adult's consent to age-restricted leaderboards, in the browser. Follow it with `invalidateLeaderboards`: the
 * consent is for every age-restricted leaderboard, and each cached one was loaded without it.
 */
export function giveNsfwConsent() {
	Cookies.set(NSFW_CONSENT_COOKIE, NSFW_CONSENT_ACK, {
		expires: NSFW_CONSENT_DAYS,
		sameSite: "strict",
		secure: true,
	});
}

/**
 * Loads every leaderboard on screen again, after a change to one. A leaderboard is keyed by its vanity or by its id, so
 * a change to a guild's can't tell which keys hold it.
 */
export async function invalidateLeaderboards(queryClient: QueryClient) {
	await queryClient.invalidateQueries({ queryKey: queryKeys.levels() });
}

const MAX_WINDOW_TITLE_LENGTH = 60;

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

/** How a leaderboard's page and its head describe the leaderboard of the guild named `guildName`. */
export function leaderboardDescription(guildName: string) {
	return `View the leveling leaderboard of ${guildName}, including rewards and multipliers!`;
}

function ellipsis(text: string, maxLength: number) {
	return text.length > maxLength ? `${text.slice(0, maxLength - 1)}…` : text;
}

/** The head of a page of a leaderboard, which names its guild when there is `guild` metadata. */
function leaderboardHead(
	guild: LevelsGuildMetadataResponse | null,
	{ canonicalEntry, indexable, page }: { canonicalEntry: string; indexable: boolean; page: number },
) {
	const titleSuffix = " • Leaderboard";
	const hasPrevious = guild !== null && page !== 1;
	const hasNext =
		guild !== null &&
		page !== LEADERBOARD_MAX_PAGE &&
		guild.approximateLevelsCount > page * LEADERBOARD_ENTRIES_PER_PAGE;

	const { meta } = pageHead(
		guild
			? {
					description: leaderboardDescription(guild.name),
					title: `${ellipsis(guild.name, MAX_WINDOW_TITLE_LENGTH - titleSuffix.length)}${titleSuffix}`,
				}
			: {
					description: "View the leveling leaderboard of a Discord server, including rewards and multipliers!",
					title: "Leaderboard",
				},
	);

	return {
		links: [
			{ href: leaderboardUrl(canonicalEntry, page), rel: "canonical" },
			...(hasPrevious ? [{ href: leaderboardUrl(canonicalEntry, page - 1), rel: "prev" }] : []),
			...(hasNext ? [{ href: leaderboardUrl(canonicalEntry, page + 1), rel: "next" }] : []),
		],
		meta: [...meta, ...(indexable ? [] : [{ content: "noindex", name: "robots" }])],
	};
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
	.handler(async ({ data: entry }) =>
		signedInOrNull(
			api.get(`${leaderboardEndpoint(entry)}/users/@me/monthly-progress`).json<GetMyMonthlyProgressResponse>(),
		),
	);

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
