import { boolean, maxValue, minValue, object, picklist, pipe } from "valibot";
import { LevelingImportBot } from "@/modules/dashboard/import/api-types.ts";
import { coerceToInt } from "@/utils/schemas.ts";

export const MIN_IMPORT_MIN_LEVEL = 3;
export const MAX_IMPORT_MIN_LEVEL = 20;

export interface ImportValues {
	/** `null` until a bot is picked. */
	bot: LevelingImportBot | null;
	minLevel: string;
	withRoleRewards: boolean;
}

export const IMPORT_DEFAULT_VALUES: ImportValues = { bot: null, minLevel: "5", withRoleRewards: false };

/** Checks the import form's values and turns them into the options the API starts an import with. */
export const importBotDataSchema = object({
	bot: picklist(Object.values(LevelingImportBot), "Select your current bot"),
	minLevel: pipe(
		coerceToInt,
		minValue(MIN_IMPORT_MIN_LEVEL, `The minimum level must be at least ${MIN_IMPORT_MIN_LEVEL}`),
		maxValue(MAX_IMPORT_MIN_LEVEL, `The minimum level must be at most ${MAX_IMPORT_MIN_LEVEL}`),
	),
	withRoleRewards: boolean(),
});
