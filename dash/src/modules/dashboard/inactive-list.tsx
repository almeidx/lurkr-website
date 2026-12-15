import { Alert, Description, type Key, Tag, TagGroup } from "@heroui/react";
import { type AnyFieldApi, useSelector } from "@tanstack/react-form";
import { type ReactNode, useId } from "react";
import { SubField } from "@/components/form/sub-field.tsx";
import type { TieredSetting } from "@/modules/dashboard/api-types.ts";

export const INACTIVE_LABEL = "Inactive without Premium";

/**
 * Stored values that a guild without Premium does not get, as muted tags under a label saying so, each with a button
 * that removes it. Nothing renders without any.
 */
export function InactiveList({ item, label = INACTIVE_LABEL, onChange, value }: InactiveListProps) {
	const labelId = useId();

	if (!value.length) {
		return null;
	}

	return (
		<div className="flex flex-col gap-1.5">
			<Description id={labelId}>{label}</Description>

			<InactiveTags
				aria-labelledby={labelId}
				item={item}
				onRemove={(keys) => onChange(value.filter((id) => !keys.has(id)))}
				value={value}
			/>
		</div>
	);
}

/** Inactive values as muted tags, which `onRemove` makes removable. */
export function InactiveTags({
	"aria-label": ariaLabel,
	"aria-labelledby": ariaLabelledBy,
	item,
	onRemove,
	value,
}: InactiveTagsProps) {
	return (
		<TagGroup aria-label={ariaLabel} aria-labelledby={ariaLabelledBy} onRemove={onRemove} size="sm">
			<TagGroup.List>
				{value.map((id) => {
					const { icon, name } = item(id);

					return (
						<Tag className="max-w-full text-muted" id={id} key={id} textValue={name}>
							{icon}
							<span className="truncate whitespace-pre">{name}</span>
							<Tag.RemoveButton aria-label="Remove" />
						</Tag>
					);
				})}
			</TagGroup.List>
		</TagGroup>
	);
}

/**
 * Warns, under a setting being changed, that saving the change deletes its inactive `values`, e.g. "2 inactive roles".
 * Nothing renders without any (`""`).
 */
export function InactiveWarning({ values }: { readonly values: string }) {
	if (!values) {
		return null;
	}

	return (
		<Alert status="warning">
			<Alert.Indicator />
			<Alert.Content>
				<Alert.Title>Saving this change removes its {values}</Alert.Title>
				<Alert.Description>Inactive values are kept only while this setting is unchanged.</Alert.Description>
			</Alert.Content>
		</Alert>
	);
}

const listFormat = new Intl.ListFormat("en", { type: "conjunction" });

/**
 * The inactive values counted in `counts`, e.g. "1 inactive role reward and 2 inactive roles", without those there are
 * none of: `""` when there are none at all. A noun's plural defaults to it with an "s".
 */
export function inactiveCounts(...counts: [count: number, noun: string, plural?: string][]): string {
	return listFormat.format(
		counts
			.filter(([count]) => count > 0)
			.map(([count, noun, plural = `${noun}s`]) => `${count} inactive ${count === 1 ? noun : plural}`),
	);
}

/**
 * Whether `field` holds its value as loaded: until it does not, saving deletes nothing of its inactive values. Read from
 * the form, so that a change inside an array-mode field re-renders the caller.
 */
export function useIsLoadedValue(field: AnyFieldApi): boolean {
	return useSelector(field.form.store, (state) => state.fieldMeta[field.name]?.isDefaultValue ?? true);
}

/**
 * The inactive values of the list `setting`, under the control of `field`, which edits its active values: those that
 * remain in the form's `inactive`, which can be removed, and a warning while the field holds a change that would
 * delete them.
 */
export function InactiveListField({ field, item, noun, plural, setting }: InactiveListFieldProps) {
	const isLoaded = useIsLoadedValue(field);

	return (
		<SubField<string[]> name={`inactive.${setting}`}>
			{(inactive) => (
				<>
					<InactiveList item={item} onChange={inactive.handleChange} value={inactive.state.value} />

					{isLoaded ? null : <InactiveWarning values={inactiveCounts([inactive.state.value.length, noun, plural])} />}
				</>
			)}
		</SubField>
	);
}

/** How an inactive value is shown. */
export interface InactiveItem {
	readonly icon?: ReactNode;
	readonly name: string;
}

interface InactiveListProps {
	/** How the value of `id` is shown. */
	item(id: string): InactiveItem;
	readonly label?: string;
	/** Called with the values that remain after one is removed. */
	onChange(value: string[]): void;
	readonly value: readonly string[];
}

interface InactiveTagsProps {
	readonly "aria-label"?: string;
	readonly "aria-labelledby"?: string;
	item(id: string): InactiveItem;
	onRemove?(keys: Set<Key>): void;
	readonly value: readonly string[];
}

interface InactiveListFieldProps {
	/** The field of the setting's active values. */
	readonly field: AnyFieldApi;
	item(id: string): InactiveItem;
	/** What a value is, e.g. `"role"`. */
	readonly noun: string;
	/** Defaults to `noun` with an "s". */
	readonly plural?: string;
	/** A tiered setting that is a list. */
	readonly setting: Exclude<TieredSetting, "mentionCooldown" | "xpMultipliers" | "xpRoleRewards">;
}
