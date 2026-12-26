import { type QueryClient, queryOptions } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { isHTTPError } from "ky";
import { parse } from "valibot";
import { type ActionResult, refusalAsData } from "@/lib/action-result.ts";
import { api } from "@/lib/api.ts";
import { queryKeys } from "@/lib/query-keys.ts";
import type { GuildMetadata, GuildSettingsPatch, GuildWithSettings } from "@/modules/dashboard/api-types.ts";
import { invalidateLeaderboards } from "@/modules/leaderboard/api.ts";
import { requiredSnowflake } from "@/utils/schemas.ts";
import { isSnowflake, type Snowflake } from "@/utils/snowflake.ts";

export const guildKeys = {
	metadata: (guildId: Snowflake) => [...queryKeys.guild(guildId), "metadata"] as const,
	/**
	 * The guild with its settings. What is worked out from the settings is keyed under them (the overview's statuses,
	 * the previews of the messages), so a write to the settings reaches all of it: `invalidateGuildSettings`. The member
	 * counts are not, though each page of them says whether tracking is on: a save would load them all again for a
	 * setting only the tracking switch changes, which invalidates them itself.
	 */
	settings: (guildId: Snowflake) => [...queryKeys.guild(guildId), "settings"] as const,
};

/**
 * Responds with a 404 unless the `guildId` route param is a snowflake. Call it before putting the param into an API
 * path: the param is attacker-controlled and the request carries the user's token.
 */
export function assertGuildId(guildId: string) {
	if (!isSnowflake(guildId)) {
		throw notFound({ routeId: "/guilds/$guildId" });
	}
}

const GUILD_UNAVAILABLE_STATUSES = new Set([401, 403, 404]);

/**
 * Reads `path` of a guild's dashboard (`""` for the guild itself), for the server function of a page's query. A guild
 * that does not exist, or is not the user's to configure, is a 404 for every page of the dashboard, which the layout's
 * route shows. The 404 has to name that route: thrown by a section's page it would be taken for the section's own, which
 * has no `notFoundComponent`, and no boundary above would show it.
 */
export async function getGuildResource<Data>(guildId: string, path: "" | `/${string}`, searchParams?: SearchParams) {
	assertGuildId(guildId);

	try {
		return await api.get(`guilds/${guildId}${path}`, { searchParams }).json<Data>();
	} catch (error) {
		if (isHTTPError(error) && GUILD_UNAVAILABLE_STATUSES.has(error.response.status)) {
			throw notFound({ routeId: "/guilds/$guildId" });
		}

		throw error;
	}
}

type SearchParams = Record<string, boolean | number | string | undefined>;

/** `null` when there is none, and `"unreadable"` when it could not be loaded: there may be one or not. */
export type OptionalResource<Data> = Data | "unreadable" | null;

/**
 * An `OptionalResource` as a server function sends it, with `false` for `"unreadable"`: a tab opened before the two were
 * told apart reads `false` as none, and any other value as the resource.
 */
type OptionalResourceAnswer<Data> = Data | false | null;

export function optionalResource<Data>(answer: OptionalResourceAnswer<Data>): OptionalResource<Data> {
	return answer === false ? "unreadable" : answer;
}

/**
 * Reads `resource` of a guild's leveling data for a page that works without it. A failure to load it is logged as
 * failing to fetch `what`. Turn the answer into the resource with `optionalResource`.
 */
export async function getOptionalLevelingResource<Data>(
	guildId: string,
	resource: string,
	what: string,
): Promise<OptionalResourceAnswer<Data>> {
	assertGuildId(guildId);

	try {
		return await api.get(`levels/${guildId}/${resource}`).json<Data>();
	} catch (error) {
		if (isHTTPError(error) && error.response.status === 404) {
			return null;
		}

		console.error(`Failed to fetch ${what}`, error);
		return false;
	}
}

const getGuildMetadata = createServerFn()
	.validator((guildId: string) => guildId)
	.handler(async ({ data: guildId }) => getGuildResource<GuildMetadata>(guildId, "/metadata"));

/**
 * The guild of a dashboard: its name, icon and premium status. The layout's route waits for it, which makes an unknown
 * guild a 404 and one that can't be read the route's error, and the server pickers read it.
 */
export function guildMetadataQueryOptions(guildId: string) {
	return queryOptions({
		queryFn: async () => getGuildMetadata({ data: guildId }),
		queryKey: guildKeys.metadata(guildId),
	});
}

const getGuildSettings = createServerFn()
	.validator((guildId: string) => guildId)
	.handler(async ({ data: guildId }) => getGuildResource<GuildWithSettings>(guildId, ""));

/** A guild with its settings. Every page of a guild's dashboard reads the same query, and a save refetches it. */
export function guildSettingsQueryOptions(guildId: string) {
	return queryOptions({
		queryFn: async () => getGuildSettings({ data: guildId }),
		queryKey: guildKeys.settings(guildId),
	});
}

export type SaveResult = ActionResult<{
	/** Roles the save took off the mention cooldown while unmentionable, which stay that way. */
	readonly untrackedMentionedRoleIds: Snowflake[];
}>;

/** Saves some of a guild's settings. Follow a save that went through with `invalidateGuildSettings`. */
export const patchGuildSettings = createServerFn({ method: "POST" })
	.validator((data: { guildId: string; settings: GuildSettingsPatch }) => ({
		guildId: parse(requiredSnowflake, data.guildId),
		settings: data.settings,
	}))
	.handler(async ({ data: { guildId, settings } }): Promise<SaveResult> =>
		refusalAsData(
			`update guild ${guildId} settings`,
			api
				.patch(`guilds/${guildId}`, { json: settings })
				.json<{ untrackedMentionedRoleIds?: Snowflake[] }>()
				.then(({ untrackedMentionedRoleIds = [] }) => ({ untrackedMentionedRoleIds })),
		),
	);

/**
 * Brings the cache in line with a write to a guild's settings: the settings, everything keyed under them, and the
 * leaderboards, which are keyed by the guild's id or its vanity. An answer that is still on its way was worked out from
 * the settings the write replaced, and is not kept.
 */
export function invalidateGuildSettings(queryClient: QueryClient, guildId: Snowflake) {
	const queryKey = guildKeys.settings(guildId);

	void queryClient.cancelQueries({ queryKey });
	void queryClient.invalidateQueries({ queryKey });
	void invalidateLeaderboards(queryClient);
}
