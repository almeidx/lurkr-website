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
