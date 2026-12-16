import type { AnyFieldApi } from "@tanstack/react-form";
import { EntryList, EntryRow } from "@/components/form/entry-list.tsx";
import { fieldAria } from "@/components/form/field-error.tsx";
import { Input } from "@/components/form/input.tsx";
import { Label } from "@/components/form/label.tsx";
import { selectionProps } from "@/components/form/multi-select.tsx";
import { SubField } from "@/components/form/sub-field.tsx";
import { XpMultiplierType } from "@/modules/dashboard/api-types.ts";
import { limitFor, limitLabel, PREMIUM_LIMITS } from "@/modules/dashboard/limits.ts";
import { MAX_XP_MULTIPLIER_VALUE, MIN_XP_MULTIPLIER_VALUE } from "@/modules/dashboard/multipliers/limits.ts";
import type { MultiplierValues } from "@/modules/dashboard/multipliers/schema.ts";
import { type Targets, TargetSelector } from "@/modules/dashboard/target-selector.tsx";
import type { Snowflake } from "@/utils/snowflake.ts";

const KINDS = {
	channels: { plural: "channels", singular: "channel", type: XpMultiplierType.Channel },
	roles: { plural: "roles", singular: "role", type: XpMultiplierType.Role },
} as const;

/**
 * The multipliers of the given `roles`, or of the given `channels`, in `field` (`MultiplierValues[]` of both types,
 * bound in array mode), each edited in place. A new one is added empty, after the others: they are saved in order of
 * value.
 */
export function TargetMultipliers({ field, premium, ...targets }: TargetMultipliersProps) {
	const { plural: targetName, singular: targetNoun, type } = KINDS["roles" in targets ? "roles" : "channels"];
	const maxTargets = limitFor("xpMultiplierTargets", premium);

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
				{({ id, isNew, name, onRemove }) => (
					<SubField<string> name={`${name}.multiplier`}>
						{(value) => (
							<SubField<Snowflake[]> name={`${name}.targets`}>
								{(targetIds) => (
									<EntryRow
										fields={[value, targetIds]}
										onRemove={onRemove}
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
									</EntryRow>
								)}
							</SubField>
						)}
					</SubField>
				)}
			</EntryList>
		</>
	);
}

type TargetMultipliersProps = Targets & {
	readonly field: AnyFieldApi;
	readonly premium: boolean;
};
