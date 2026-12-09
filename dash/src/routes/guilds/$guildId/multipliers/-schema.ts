import { array, boolean, enum as enum_, maxLength, maxValue, minValue, number, object, pipe, string } from "valibot";
import { limitFor, MAX_XP_MULTIPLIER_VALUE, MIN_XP_MULTIPLIER_VALUE } from "@/lib/guild-config.ts";
import { type GuildSettings, type XpMultiplier, XpMultiplierType } from "@/lib/guild.ts";
import { snowflakeList } from "@/utils/schemas.ts";

export interface MultipliersValues {
	prioritiseMultiplierRoleHierarchy: boolean;
	voteBoostedXp: boolean;
	xpGlobalMultiplier: number;
	xpMultipliers: XpMultiplier[];
}

export function multipliersValues(settings: GuildSettings): MultipliersValues {
	return {
		prioritiseMultiplierRoleHierarchy: settings.prioritiseMultiplierRoleHierarchy,
		voteBoostedXp: settings.voteBoostedXp,
		xpGlobalMultiplier: settings.xpGlobalMultiplier,
		xpMultipliers: settings.xpMultipliers,
	};
}

const OUT_OF_RANGE = `Expected a multiplier from ${MIN_XP_MULTIPLIER_VALUE} to ${MAX_XP_MULTIPLIER_VALUE}`;

const multiplierValue = pipe(
	number(),
	minValue(MIN_XP_MULTIPLIER_VALUE, OUT_OF_RANGE),
	maxValue(MAX_XP_MULTIPLIER_VALUE, OUT_OF_RANGE),
);

export function multipliersSchema(premium: boolean) {
	const maxMultipliers = limitFor("xpMultipliers", premium);

	return object({
		prioritiseMultiplierRoleHierarchy: boolean(),
		voteBoostedXp: boolean(),
		xpGlobalMultiplier: multiplierValue,
		xpMultipliers: pipe(
			array(
				object({
					id: string(),
					multiplier: multiplierValue,
					targets: snowflakeList(limitFor("xpMultiplierTargets", premium)),
					type: enum_(XpMultiplierType),
				}),
			),
			maxLength(maxMultipliers, `Expected at most ${maxMultipliers} multipliers`),
		),
	});
}
