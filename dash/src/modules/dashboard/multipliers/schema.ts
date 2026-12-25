import {
	array,
	boolean,
	enum as enum_,
	maxLength,
	maxValue,
	minLength,
	minValue,
	number,
	object,
	pipe,
	regex,
	string,
	transform,
	trim,
} from "valibot";
import {
	type GuildSettings,
	type XpMultiplier,
	XpMultiplierMode,
	XpMultiplierType,
} from "@/modules/dashboard/api-types.ts";
import { limitFor } from "@/modules/dashboard/limits.ts";
import { MAX_XP_MULTIPLIER_VALUE, MIN_XP_MULTIPLIER_VALUE } from "@/modules/xp/limits.ts";
import { snowflakeList, uniqueBy } from "@/utils/schemas.ts";

export interface MultipliersValues {
	prioritiseMultiplierRoleHierarchy: boolean;
	voteBoostedXp: boolean;
	xpGlobalMultiplier: number;
	xpMultiplierMode: XpMultiplierMode;
	xpMultipliers: MultiplierValues[];
}

export interface MultiplierValues extends Omit<XpMultiplier, "multiplier"> {
	/** As typed, `""` until it is. */
	multiplier: string;
}

export function multipliersValues(settings: GuildSettings): MultipliersValues {
	return {
		prioritiseMultiplierRoleHierarchy: settings.prioritiseMultiplierRoleHierarchy,
		voteBoostedXp: settings.voteBoostedXp,
		xpGlobalMultiplier: settings.xpGlobalMultiplier,
		xpMultiplierMode: settings.xpMultiplierMode,
		xpMultipliers: settings.xpMultipliers.map((multiplier) => ({
			...multiplier,
			multiplier: String(multiplier.multiplier),
		})),
	};
}

const OUT_OF_RANGE = `Expected a multiplier from ${MIN_XP_MULTIPLIER_VALUE} to ${MAX_XP_MULTIPLIER_VALUE}`;

const multiplierValue = pipe(
	number(),
	minValue(MIN_XP_MULTIPLIER_VALUE, OUT_OF_RANGE),
	maxValue(MAX_XP_MULTIPLIER_VALUE, OUT_OF_RANGE),
);

/** A multiplier typed in a text box, as the box holds it. */
const typedMultiplierValue = pipe(
	string(),
	trim(),
	// Before `Number()`, which reads `""` as 0 and accepts hex and exponent forms
	regex(/^(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/, "Expected a number with at most 2 decimals"),
	transform(Number),
	multiplierValue,
);

export function multipliersSchema(premium: boolean) {
	const maxMultipliers = limitFor("xpMultipliers", premium);

	return object({
		prioritiseMultiplierRoleHierarchy: boolean(),
		voteBoostedXp: boolean(),
		xpGlobalMultiplier: multiplierValue,
		xpMultiplierMode: enum_(XpMultiplierMode),
		xpMultipliers: pipe(
			array(
				object({
					id: string(),
					multiplier: typedMultiplierValue,
					targets: pipe(
						snowflakeList(limitFor("xpMultiplierTargets", premium)),
						minLength(1, "Pick what this multiplier applies to"),
					),
					type: enum_(XpMultiplierType),
				}),
			),
			maxLength(maxMultipliers, `Expected at most ${maxMultipliers} multipliers`),
			uniqueBy(
				"multiplier",
				"Another multiplier of this kind has this value",
				({ multiplier, type }) => `${type} ${multiplier}`,
			),
			transform((multipliers) => multipliers.toSorted((a, b) => a.multiplier - b.multiplier)),
		),
	});
}
