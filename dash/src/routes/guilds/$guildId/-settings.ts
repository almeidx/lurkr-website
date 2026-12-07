import { queryOptions } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { isHTTPError } from "ky";
import { type BaseIssue, type GenericSchema, getDotPath, parse, safeParse } from "valibot";
import { api } from "@/lib/api.ts";
import type { Guild, GuildSettings, SaveResult } from "@/lib/guild.ts";
import { queryKeys } from "@/lib/query-keys.ts";
import type { Snowflake } from "@/utils/discord-cdn.ts";
import { isSnowflake } from "@/utils/is-snowflake.ts";
import { requiredSnowflake } from "@/utils/schemas.ts";

/**
 * Responds with a 404 unless the `guildId` route param is a snowflake. Call it before putting the param into an API
 * path: the param is attacker-controlled and the request carries the user's token.
 */
export function assertGuildId(guildId: string) {
	if (!isSnowflake(guildId)) {
		throw notFound();
	}
}

const GUILD_UNAVAILABLE_STATUSES = new Set([401, 403, 404]);

export async function orGuildNotFound<Data>(request: Promise<Data>): Promise<Data> {
	try {
		return await request;
	} catch (error) {
		if (isHTTPError(error) && GUILD_UNAVAILABLE_STATUSES.has(error.response.status)) {
			throw notFound();
		}

		throw error;
	}
}

export const getGuildSettings = createServerFn()
	.validator((guildId: string) => guildId)
	.handler(async ({ data: guildId }) => {
		assertGuildId(guildId);

		return orGuildNotFound(api.get(`guilds/${guildId}`).json<{ guild: Guild; settings: GuildSettings }>());
	});

const patchGuildSettings = createServerFn({ method: "POST" })
	.validator((data: { guildId: string; settings: Partial<GuildSettings> }) => ({
		guildId: parse(requiredSnowflake, data.guildId),
		settings: data.settings,
	}))
	.handler(async ({ data: { guildId, settings } }): Promise<SaveResult> => {
		try {
			const { untrackedMentionedRoleIds = [] } = await api
				.patch(`guilds/${guildId}`, { json: settings })
				.json<{ untrackedMentionedRoleIds?: Snowflake[] }>();

			return { ok: true, untrackedMentionedRoleIds };
		} catch (error) {
			if (!isHTTPError(error)) {
				throw error;
			}

			console.error(`Failed to update guild ${guildId} settings:`, error.data);
			return { error: error.message, ok: false };
		}
	});

/**
 * Checks the values of a settings form against `schema` and saves the result. The check is for immediate feedback:
 * the API is what enforces the limits.
 */
export async function saveSettings(
	guildId: string,
	schema: GenericSchema<unknown, Partial<GuildSettings>>,
	values: Record<string, string>,
): Promise<SaveResult> {
	const result = safeParse(schema, values);
	if (!result.success) {
		return { error: describeIssues(result.issues), ok: false };
	}

	return patchGuildSettings({ data: { guildId, settings: result.output } });
}

function describeIssues(issues: readonly BaseIssue<unknown>[]) {
	return issues
		.map((issue) => {
			const path = getDotPath(issue);
			return path ? `${path}: ${issue.message}` : issue.message;
		})
		.join("\n");
}

/** A guild with its settings. Every page of a guild's dashboard reads the same query, and a save refetches it. */
export function guildSettingsQueryOptions(guildId: string) {
	return queryOptions({
		queryFn: async () => getGuildSettings({ data: guildId }),
		queryKey: queryKeys.guildSettings(guildId),
	});
}
