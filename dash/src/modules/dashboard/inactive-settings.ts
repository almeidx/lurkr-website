import { evaluate } from "@tanstack/react-form";
import {
	type GuildSettings,
	type GuildSettingsPatch,
	type InactiveSettings,
	TIERED_SETTINGS,
	type TieredSetting,
} from "@/modules/dashboard/api-types.ts";

/** The tiered settings among a form's values. */
export type TieredKeys<Values> = keyof Values & TieredSetting;

/**
 * The values of a settings form: the page's own, and in `inactive`, what remains of the inactive values of each
 * tiered setting among them.
 */
export type SettingsFormValues<Values> = Values & { inactive: Pick<InactiveSettings, TieredKeys<Values>> };

/** `values` with the inactive values of the tiered settings among them. */
export function settingsFormValues<Values extends object>(
	values: Values,
	inactive: InactiveSettings,
): SettingsFormValues<Values> {
	const kept = TIERED_SETTINGS.filter((key) => key in values).map((key) => [key, inactive[key]]);

	return { ...values, inactive: Object.fromEntries(kept) as Pick<InactiveSettings, TieredKeys<Values>> };
}

/**
 * The body of a save of `settings`, which the form's `edited` values were checked into, against the `loaded` ones.
 * For each tiered setting of the form:
 *
 * - its value changed: it is sent, and the API deletes its inactive values. Nothing for it is in `inactive`.
 * - its value is as loaded, and inactive values were removed: `inactive` holds those that remain.
 * - neither: nothing for it is in `inactive`.
 */
export function settingsPatch<Values extends object>(
	settings: Partial<GuildSettings>,
	loaded: SettingsFormValues<Values>,
	edited: SettingsFormValues<Values>,
): GuildSettingsPatch {
	const keys = Object.keys(edited.inactive) as TieredKeys<Values>[];
	const inactive = Object.fromEntries(
		keys.flatMap((key) =>
			evaluate(edited[key], loaded[key]) && !evaluate(edited.inactive[key], loaded.inactive[key])
				? [[key, edited.inactive[key]]]
				: [],
		),
	);

	return Object.keys(inactive).length ? { ...settings, inactive } : settings;
}

/**
 * The inactive values the API holds after a save of the form's `edited` values against the `loaded` ones: none for a
 * tiered setting whose value changed, and for the others what the form holds. For when the save cannot be read back.
 */
export function savedInactiveValues<Values extends object>(
	loaded: SettingsFormValues<Values>,
	edited: SettingsFormValues<Values>,
): SettingsFormValues<Values>["inactive"] {
	const keys = Object.keys(edited.inactive) as TieredKeys<Values>[];
	const saved = keys.map((key) => {
		const kept = edited.inactive[key];
		return [key, evaluate(edited[key], loaded[key]) ? kept : Array.isArray(kept) ? [] : null];
	});

	return Object.fromEntries(saved) as SettingsFormValues<Values>["inactive"];
}

/**
 * The inactive `rows` of a role reward or multiplier list, with the inactive `items` of row `id` replaced. A row left
 * without any is dropped: the API keeps none of it, and does not take a row without items.
 */
export function withInactiveItems<Row extends { id: string }, Key extends keyof Row>(
	rows: readonly Row[],
	id: string,
	key: Key,
	items: Row[Key] & readonly unknown[],
): Row[] {
	return rows.flatMap((row) => {
		if (row.id !== id) return [row];
		return items.length ? [{ ...row, [key]: items }] : [];
	});
}
