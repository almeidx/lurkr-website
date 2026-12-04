import { createServerFn } from "@tanstack/react-start";
import { isHTTPError } from "ky";
import { parse } from "valibot";
import { api } from "@/lib/api.ts";
import type { ActionResult } from "@/lib/guild.ts";
import { requiredSnowflake } from "@/utils/schemas.ts";

export const resetGuildData = createServerFn({ method: "POST" })
	.validator((guildId: string) => parse(requiredSnowflake, guildId))
	.handler(async ({ data: guildId }): Promise<ActionResult> => {
		try {
			await api.delete(`guilds/${guildId}`);

			return { ok: true };
		} catch (error) {
			if (!isHTTPError(error)) {
				throw error;
			}

			console.error(`Failed to reset guild ${guildId} data:`, error.data);
			return { error: error.message, ok: false };
		}
	});

/**
 * The guild's leveling data export, or `null` if there is none or it can't be loaded: either way the page offers to
 * create one.
 */
export const getLevelingExport = createServerFn()
	.validator((guildId: string) => parse(requiredSnowflake, guildId))
	.handler(async ({ data: guildId }) => {
		try {
			return await api.get(`levels/${guildId}/export`).json<LevelingExport>();
		} catch (error) {
			if (!isHTTPError(error) || error.response.status !== 404) {
				console.error("Failed to fetch the leveling data export", error);
			}

			return null;
		}
	});

export interface LevelingExport {
	url: string;
}
