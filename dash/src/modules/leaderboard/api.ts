import { createServerFn } from "@tanstack/react-start";
import { isHTTPError } from "ky";
import { integer, maxValue, minValue, number, parse, pipe } from "valibot";
import { api } from "@/lib/api.ts";
import type { ActionResult } from "@/modules/dashboard/api-types.ts";
import { MAX_XP } from "@/modules/xp-curve/xp-curve.ts";
import { requiredSnowflake } from "@/utils/schemas.ts";

const xpSchema = pipe(number(), integer(), minValue(0), maxValue(MAX_XP));

interface UpdatedLevel {
	readonly level: number;
	readonly messageCount: number;
	readonly xp: number;
}

export type UpdateUserXpResult =
	| { readonly level: UpdatedLevel; readonly ok: true }
	| { readonly error: string; readonly ok: false };

export const updateUserXp = createServerFn({ method: "POST" })
	.validator((data: { guildId: string; userId: string; xp: number }) => ({
		guildId: parse(requiredSnowflake, data.guildId),
		userId: parse(requiredSnowflake, data.userId),
		xp: parse(xpSchema, data.xp),
	}))
	.handler(async ({ data: { guildId, userId, xp } }): Promise<UpdateUserXpResult> => {
		try {
			const { level } = await api
				.patch(`levels/${guildId}/users/${userId}`, { json: { xp } })
				.json<{ level: UpdatedLevel }>();

			return { level, ok: true };
		} catch (error) {
			if (!isHTTPError(error)) {
				throw error;
			}

			console.error(`Failed to update user ${userId} XP in guild ${guildId}:`, error.data);
			return { error: error.message, ok: false };
		}
	});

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
