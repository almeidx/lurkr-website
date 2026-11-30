import { createServerFn } from "@tanstack/react-start";
import { isHTTPError } from "ky";
import { parse } from "valibot";
import { api } from "@/lib/api.ts";
import type { ActionResult } from "@/lib/guild.ts";
import { requiredSnowflake } from "@/utils/schemas.ts";

export const resetUserLevel = createServerFn({ method: "POST" })
	.validator((data: { guildId: string; userId: string }) => ({
		guildId: parse(requiredSnowflake, data.guildId),
		userId: parse(requiredSnowflake, data.userId),
	}))
	.handler(async ({ data: { guildId, userId } }): Promise<ActionResult> => {
		try {
			await api.delete(`levels/${guildId}/users/${userId}`);

			return { ok: true };
		} catch (error) {
			if (!isHTTPError(error)) {
				throw error;
			}

			console.error(`Failed to reset user ${userId} level in guild ${guildId}:`, error.data);
			return { error: error.message, ok: false };
		}
	});
