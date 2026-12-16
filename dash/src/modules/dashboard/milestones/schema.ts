import { boolean, maxLength, maxValue, minLength, minValue, multipleOf, object, pipe, string, union } from "valibot";
import type { GuildSettings } from "@/modules/dashboard/api-types.ts";
import { limitFor } from "@/modules/dashboard/limits.ts";
import {
	MAX_MILESTONES_INTERVAL,
	MAX_MILESTONES_MESSAGE_LENGTH,
	MILESTONES_INTERVAL_MULTIPLE_OF,
	MIN_MILESTONES_INTERVAL,
	MIN_MILESTONES_MESSAGE_LENGTH,
} from "@/modules/dashboard/milestones/limits.ts";
import { coerceToInt, emptyStringToNull, snowflake, snowflakeList } from "@/utils/schemas.ts";
import type { Snowflake } from "@/utils/snowflake.ts";

export interface MilestonesValues {
	milestonesChannel: Snowflake | null;
	/** As typed, so the schema can report a value that is not a number. `number` is the input `coerceToInt` also takes. */
	milestonesInterval: string;
	/** Empty for no custom message. */
	milestonesMessage: string;
	milestonesRoles: Snowflake[];
	storeMilestones: boolean;
}

export function milestonesValues(settings: GuildSettings): MilestonesValues {
	return {
		milestonesChannel: settings.milestonesChannel,
		milestonesInterval: String(settings.milestonesInterval),
		milestonesMessage: settings.milestonesMessage ?? "",
		milestonesRoles: settings.milestonesRoles,
		storeMilestones: settings.storeMilestones,
	};
}

export function milestonesSchema(premium: boolean) {
	return object({
		milestonesChannel: snowflake,
		milestonesInterval: pipe(
			coerceToInt,
			minValue(MIN_MILESTONES_INTERVAL),
			maxValue(MAX_MILESTONES_INTERVAL),
			multipleOf(MILESTONES_INTERVAL_MULTIPLE_OF),
		),
		milestonesMessage: union([
			emptyStringToNull,
			pipe(string(), minLength(MIN_MILESTONES_MESSAGE_LENGTH), maxLength(MAX_MILESTONES_MESSAGE_LENGTH)),
		]),
		milestonesRoles: snowflakeList(limitFor("milestonesRoles", premium)),
		storeMilestones: boolean(),
	});
}
