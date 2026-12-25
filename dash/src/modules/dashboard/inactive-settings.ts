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
 * A tiered setting sent with another value than the API holds loses its inactive values, and the API takes none with it.
 * So `inactive` only holds those of settings that are not sent: what remains of them when some were removed. What was
 * removed of a setting that is sent is up to `unsentInactiveValues`.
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
 * What the API holds of a form's inactive values after a save of `patch`, for when the save cannot be read back: none
 * for a tiered setting sent with another value than it was `loaded` with, those it was loaded with for one sent with the
 * same value, and what the form holds for the others.
 */
export function savedInactiveValues<Inactive extends Partial<InactiveSettings>>(
	loaded: Partial<GuildSettings>,
	patch: GuildSettingsPatch,
	loadedInactive: Inactive,
	editedInactive: Inactive,
): Inactive {
	const saved = (Object.entries(editedInactive) as [TieredSetting, unknown][]).map(([key, kept]) => {
		if (!(key in patch)) return [key, kept];
		if (evaluate(patch[key], loaded[key])) return [key, loadedInactive[key]];
		return [key, Array.isArray(kept) ? [] : null];
	});

	return Object.fromEntries(saved) as Inactive;
}

/**
 * The inactive values a form holds after a save that left the `saved` ones: these, without what was removed in the form,
 * so what was `loaded` and is not among the `edited` ones. Most removals went with the save, which leaves nothing to
 * take out. The others stay removed in the form, for the next save to send: those of a setting that was itself sent and
 * kept its inactive values, as the API had its value already, and those made while the save ran.
 */
export function unsentInactiveValues<Inactive extends Partial<InactiveSettings>>(
	loaded: Inactive,
	edited: Inactive,
	saved: Inactive,
): Inactive {
	const held = (Object.keys(saved) as TieredSetting[]).map((key) => [
		key,
		withoutRemoved(key, saved[key], loaded[key], edited[key]),
	]);

	return Object.fromEntries(held) as Inactive;
}

/** What the rows of the tiered settings that are lists of rows hold inactive values in. */
const ROW_ITEMS: Partial<Record<TieredSetting, string>> = { xpMultipliers: "targets", xpRoleRewards: "roleIds" };

type InactiveRow = Record<string, readonly unknown[]> & { id: string };

function withoutRemoved(key: TieredSetting, saved: unknown, loaded: unknown, edited: unknown): unknown {
	if (!Array.isArray(saved)) {
		return saved === loaded ? edited : saved;
	}

	const field = ROW_ITEMS[key];
	if (!field) {
		return withoutRemovedItems(saved, loaded as unknown[], edited as unknown[]);
	}

	const itemsOf = (rows: unknown, id: string) => (rows as InactiveRow[]).find((row) => row.id === id)?.[field] ?? [];

	return (saved as InactiveRow[]).flatMap((row) =>
		withInactiveItems(
			[row],
			row.id,
			field,
			withoutRemovedItems(row[field] ?? [], itemsOf(loaded, row.id), itemsOf(edited, row.id)),
		),
	);
}

function withoutRemovedItems(saved: readonly unknown[], loaded: readonly unknown[], edited: readonly unknown[]) {
	return saved.filter((item) => !loaded.includes(item) || edited.includes(item));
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
