import { evaluate } from "@tanstack/react-form";
import { type GenericSchema, safeParse } from "valibot";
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
 * What a save of the form's `values` as loaded would send, to tell the edited settings by. `schema` may refuse a
 * loaded value, such as a custom channel that was deleted since. It then still puts out what it made of each value on
 * its own, and what it makes of several together is as `stored`.
 */
export function loadedSettings<Values>(
	schema: GenericSchema<Values, Partial<GuildSettings>>,
	values: NoInfer<Values>,
	stored: GuildSettings,
): Partial<GuildSettings> {
	return { ...stored, ...(safeParse(schema, values).output as Partial<GuildSettings>) };
}

/**
 * For a setting that only means something with another one, that other one, which is sent along with it: a list of
 * channels is of those that give XP or of those that don't, and only one type of announcement uses the channel.
 */
const READ_WITH = {
	xpAnnounceChannel: "xpAnnounceChannelType",
	xpChannels: "xpChannelMode",
} as const satisfies Partial<Record<keyof GuildSettings, keyof GuildSettings>>;

/**
 * The body of a save: the `edited` settings that are not as `loaded`. Another admin may have changed the others since,
 * and sending one back undoes that. Empty when nothing was edited, which the API refuses.
 *
 * A tiered setting that is sent loses its inactive values. For one that is not, and had inactive values removed,
 * `inactive` holds those that remain.
 */
export function settingsPatch<Inactive extends Partial<InactiveSettings>>(
	loaded: Partial<GuildSettings>,
	edited: Partial<GuildSettings>,
	loadedInactive: Inactive,
	editedInactive: Inactive,
): GuildSettingsPatch {
	const isEdited = (key: string) => !evaluate(edited[key as keyof GuildSettings], loaded[key as keyof GuildSettings]);
	const keys = new Set(Object.keys(edited).filter(isEdited));

	for (const [key, other] of Object.entries(READ_WITH)) {
		if (keys.has(key)) keys.add(other);
	}

	const patch: GuildSettingsPatch = Object.fromEntries(Object.entries(edited).filter(([key]) => keys.has(key)));
	const inactive = Object.entries(editedInactive).filter(
		([key, kept]) => !keys.has(key) && !evaluate(kept, loadedInactive[key as TieredSetting]),
	);

	return inactive.length ? { ...patch, inactive: Object.fromEntries(inactive) } : patch;
}

/**
 * What the API holds of the form's `inactive` values after a save of `patch`: none for a tiered setting that was sent,
 * and for the others what the form holds. For when the save cannot be read back.
 */
export function savedInactiveValues<Inactive extends Partial<InactiveSettings>>(
	patch: GuildSettingsPatch,
	inactive: Inactive,
): Inactive {
	const saved = Object.entries(inactive).map(([key, kept]) => [
		key,
		key in patch ? (Array.isArray(kept) ? [] : null) : kept,
	]);

	return Object.fromEntries(saved) as Inactive;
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
