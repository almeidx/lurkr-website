import type { AnyFieldApi } from "@tanstack/react-form";
import { memo } from "react";
import { EntryList, EntryRow, type ListedEntry } from "@/components/form/entry-list.tsx";
import { fieldAria, selectionProps } from "@/components/form/field-error.tsx";
import { Input } from "@/components/form/input.tsx";
import { Label } from "@/components/form/label.tsx";
import { SubField } from "@/components/form/sub-field.tsx";
import { type XpMultiplier, XpMultiplierType } from "@/modules/dashboard/api-types.ts";
import { channelItem } from "@/modules/dashboard/channel-selector.tsx";
import { InactiveEntryList, InactiveEntryRow } from "@/modules/dashboard/inactive-entry-list.tsx";
import {
	inactiveCounts,
	InactiveList,
	InactiveTags,
	InactiveWarning,
	useIsLoadedValue,
} from "@/modules/dashboard/inactive-list.tsx";
import { withInactiveItems } from "@/modules/dashboard/inactive-settings.ts";
import { limitFor, limitLabel, PREMIUM_LIMITS } from "@/modules/dashboard/limits.ts";
import type { MultiplierValues } from "@/modules/dashboard/multipliers/schema.ts";
import { roleItem } from "@/modules/dashboard/role-selector.tsx";
import { type Targets, TargetSelector } from "@/modules/dashboard/target-selector.tsx";
import { MAX_XP_MULTIPLIER_VALUE, MIN_XP_MULTIPLIER_VALUE } from "@/modules/xp/limits.ts";
import type { Snowflake } from "@/utils/snowflake.ts";

const KINDS = {
	channels: { plural: "channels", singular: "channel", type: XpMultiplierType.Channel },
	roles: { plural: "roles", singular: "role", type: XpMultiplierType.Role },
} as const;

/** A multiplier, with its inactive targets and the errors of its value and targets under it. */
function MultiplierRow({
	id,
	inactiveTargets,
	index,
	isNew,
	maxTargets,
	name,
	onInactiveChange,
	onRemove,
	...targets
}: MultiplierRowProps) {
	const { plural: targetName, singular: targetNoun } = KINDS["roles" in targets ? "roles" : "channels"];
	const targetTag = "roles" in targets ? roleItem(targets.roles) : channelItem(targets.channels);

	return (
		<SubField<string> name={`${name}.multiplier`}>
			{(value) => (
				<SubField<Snowflake[]> name={`${name}.targets`}>
					{(targetIds) => (
						<EntryRow
							fields={[value, targetIds]}
							onRemove={() => onRemove(index)}
							removeLabel={
								value.state.value
									? `Remove the ${value.state.value}x ${targetNoun} multiplier`
									: `Remove the new ${targetNoun} multiplier`
							}
							value={
								<Input
									{...fieldAria(value)}
									aria-label="Multiplier"
									// oxlint-disable-next-line jsx-a11y/no-autofocus -- the row was just added to be filled in
									autoFocus={isNew}
									id={`${targetNoun}-multiplier-value-${id}`}
									inputMode="decimal"
									max={MAX_XP_MULTIPLIER_VALUE}
									min={MIN_XP_MULTIPLIER_VALUE}
									onBlur={value.handleBlur}
									onChange={value.handleChange}
									placeholder="e.g. 1.5"
									prefix="×"
									step={MIN_XP_MULTIPLIER_VALUE}
									type="number"
									value={value.state.value}
								/>
							}
							valueClassName="sm:w-32"
						>
							<div className="flex flex-col gap-2">
								<TargetSelector
									{...targets}
									{...selectionProps(targetIds)}
									aria-label={
										value.state.value
											? `${value.state.value}x multiplier ${targetName}`
											: `New multiplier ${targetName}`
									}
									inputId={`${targetNoun}-multiplier-targets-${id}`}
									max={maxTargets}
								/>

								<InactiveList
									item={targetTag}
									onChange={(remaining) =>
										onInactiveChange((multipliers) => withInactiveItems(multipliers, id, "targets", remaining))
									}
									value={inactiveTargets ?? []}
								/>
							</div>
						</EntryRow>
					)}
				</SubField>
			)}
		</SubField>
	);
}

const MemoizedMultiplierRow = memo(MultiplierRow);

/**
 * The multipliers of the given `roles`, or of the given `channels`, in `field` (`MultiplierValues[]` of both types,
 * bound in array mode), each edited in place. A new one is added empty, after the others: they are saved in order of
 * value.
 *
 * The form's `inactive.xpMultipliers` holds the inactive ones: the inactive targets of a saved multiplier are shown
 * under its targets, and the wholly inactive multipliers of the kind under the list.
 */
export function TargetMultipliers({ field, premium, savedIds, ...targets }: TargetMultipliersProps) {
	const { plural: targetName, singular: targetNoun, type } = KINDS["roles" in targets ? "roles" : "channels"];
	const maxTargets = limitFor("xpMultiplierTargets", premium);
	const targetTag = "roles" in targets ? roleItem(targets.roles) : channelItem(targets.channels);

	return (
		<SubField<XpMultiplier[]> name="inactive.xpMultipliers">
			{(inactive) => {
				const inactiveMultipliers = inactive.state.value;

				return (
					<>
						<Label sub={limitLabel("xpMultiplierTargets", `${targetName} per multiplier`)}>
							Manage your {targetNoun} multipliers…
						</Label>

						<EntryList<MultiplierValues>
							addLabel={`Add ${targetNoun} multiplier`}
							field={field}
							filter={(multiplier) => multiplier.type === type}
							max={limitFor("xpMultipliers", premium)}
							onAdd={(id) => field.pushValue({ id, multiplier: "", targets: [], type } satisfies MultiplierValues)}
							premiumMax={premium ? undefined : PREMIUM_LIMITS.xpMultipliers.premium}
							unit="multipliers, role and channel ones together"
						>
							{(entry) => (
								<MemoizedMultiplierRow
									{...entry}
									{...targets}
									inactiveTargets={
										savedIds.includes(entry.id)
											? inactiveMultipliers.find((multiplier) => multiplier.id === entry.id)?.targets
											: undefined
									}
									maxTargets={maxTargets}
									onInactiveChange={inactive.handleChange}
								/>
							)}
						</EntryList>

						<InactiveEntryList>
							{inactiveMultipliers.flatMap((multiplier) =>
								multiplier.type === type && !savedIds.includes(multiplier.id) ? (
									<InactiveEntryRow
										key={multiplier.id}
										onRemove={() => inactive.handleChange(inactiveMultipliers.filter(({ id }) => id !== multiplier.id))}
										removeLabel={`Remove the inactive ${multiplier.multiplier}x ${targetNoun} multiplier`}
										value={`×${multiplier.multiplier}`}
										valueClassName="sm:w-32"
									>
										<InactiveTags
											aria-label={`${multiplier.multiplier}x multiplier ${targetName}`}
											item={targetTag}
											value={multiplier.targets}
										/>
									</InactiveEntryRow>
								) : (
									[]
								),
							)}
						</InactiveEntryList>
					</>
				);
			}}
		</SubField>
	);
}

/** Warns while `field` (`MultiplierValues[]`, bound in array mode) holds a change that would delete its inactive values. */
export function InactiveMultipliersWarning({ field, savedIds }: InactiveMultipliersWarningProps) {
	const isLoaded = useIsLoadedValue(field);

	if (isLoaded) {
		return null;
	}

	return (
		<SubField<XpMultiplier[]> name="inactive.xpMultipliers">
			{(inactive) => {
				const multipliers = inactive.state.value;
				const targetCount = (type: XpMultiplierType) =>
					multipliers.reduce(
						(total, multiplier) =>
							savedIds.includes(multiplier.id) && multiplier.type === type ? total + multiplier.targets.length : total,
						0,
					);

				return (
					<InactiveWarning
						values={inactiveCounts(
							[multipliers.filter(({ id }) => !savedIds.includes(id)).length, "multiplier"],
							[targetCount(XpMultiplierType.Role), "role"],
							[targetCount(XpMultiplierType.Channel), "channel"],
						)}
					/>
				);
			}}
		</SubField>
	);
}

type TargetMultipliersProps = Targets & {
	readonly field: AnyFieldApi;
	readonly premium: boolean;
	/** The ids of the saved multipliers. An inactive multiplier with another id is wholly inactive. */
	readonly savedIds: readonly string[];
};

type MultiplierRowProps = ListedEntry &
	Targets & {
		/** The multiplier's inactive targets. */
		readonly inactiveTargets: readonly Snowflake[] | undefined;
		readonly maxTargets: number;
		/** Updates the form's inactive multipliers. */
		onInactiveChange(update: (multipliers: XpMultiplier[]) => XpMultiplier[]): void;
	};

interface InactiveMultipliersWarningProps {
	readonly field: AnyFieldApi;
	/** The ids of the saved multipliers. An inactive multiplier with another id is wholly inactive. */
	readonly savedIds: readonly string[];
}
