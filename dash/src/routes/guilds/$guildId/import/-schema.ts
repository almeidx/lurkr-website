import { enum_, maxValue, minValue, object, pipe } from "valibot";
import { LevelingImportBot } from "@/lib/guild.ts";
import { coerceToInt, toggle } from "@/utils/schemas.ts";

export const MIN_IMPORT_MIN_LEVEL = 3;
export const MAX_IMPORT_MIN_LEVEL = 20;

export const importBotDataSchema = object({
	bot: enum_(LevelingImportBot),
	minLevel: pipe(coerceToInt, minValue(MIN_IMPORT_MIN_LEVEL), maxValue(MAX_IMPORT_MIN_LEVEL)),
	withRoleRewards: toggle,
});
