import type { AnyFieldApi } from "@tanstack/react-form";
import { useState } from "react";
import { EntryList, EntryRow } from "@/components/form/entry-list.tsx";
import { fieldAria, FieldError } from "@/components/form/field-error.tsx";
import { Input } from "@/components/form/input.tsx";
import { Label } from "@/components/form/label.tsx";
import type { SelectorProps } from "@/components/form/multi-select.tsx";
import { SubField } from "@/components/form/sub-field.tsx";
import { XpMultiplierType } from "@/modules/dashboard/api-types.ts";
import { ChannelSelector } from "@/modules/dashboard/channel-selector.tsx";
import { limitFor, limitLabel, PREMIUM_LIMITS } from "@/modules/dashboard/limits.ts";
import { MAX_XP_MULTIPLIER_VALUE, MIN_XP_MULTIPLIER_VALUE } from "@/modules/dashboard/multipliers/limits.ts";
import type { MultiplierValues } from "@/modules/dashboard/multipliers/schema.ts";
import { RoleSelector } from "@/modules/dashboard/role-selector.tsx";
import type { Channel, Role } from "@/utils/discord.ts";
import type { Snowflake } from "@/utils/snowflake.ts";

const TARGET_NAMES = {
	[XpMultiplierType.Channel]: { plural: "channels", singular: "channel" },
	[XpMultiplierType.Role]: { plural: "roles", singular: "role" },
} as const;

/**
 * The multipliers of `type` in `field` (`MultiplierValues[]` of both types, bound in array mode), each edited in
 * place. A new one is added empty, after the others: they are saved in order of value.
 */
export function TargetMultipliers({ channels, field, premium, roles, type }: TargetMultipliersProps) {
	const [addedId, setAddedId] = useState<string | null>(null);

	const multipliers: MultiplierValues[] = field.state.value;
	const maxTargets = limitFor("xpMultiplierTargets", premium);
	const { plural: targetName, singular: targetNoun } = TARGET_NAMES[type];

	function handleAdd() {
		const id = crypto.randomUUID();

		field.pushValue({ id, multiplier: "", targets: [], type } satisfies MultiplierValues);
		setAddedId(id);
	}

	return (
		<>
			<Label sub={limitLabel("xpMultiplierTargets", `${targetName} per multiplier`)}>
				Manage your {targetNoun} multipliers…
			</Label>

			<EntryList
				addLabel={`Add ${targetNoun} multiplier`}
				max={limitFor("xpMultipliers", premium)}
				onAdd={handleAdd}
				premiumMax={premium ? undefined : PREMIUM_LIMITS.xpMultipliers.premium}
				unit="multipliers, role and channel ones together"
				used={multipliers.length}
			>
				{multipliers.flatMap(({ id, type: multiplierType }, index) =>
					multiplierType === type ? (
						<SubField<string> key={id} name={`${field.name}[${index}].multiplier`}>
							{(value) => (
								<SubField<Snowflake[]> name={`${field.name}[${index}].targets`}>
									{(targets) => (
										<EntryRow
											errors={
												<>
													<FieldError field={value} />
													<FieldError field={targets} />
												</>
											}
											onRemove={() => field.removeValue(index)}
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
													autoFocus={id === addedId}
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
												{...fieldAria(targets)}
												aria-label={
													value.state.value
														? `${value.state.value}x multiplier ${targetName}`
														: `New multiplier ${targetName}`
												}
												channels={channels}
												inputId={`${targetNoun}-multiplier-targets-${id}`}
												max={maxTargets}
												onBlur={targets.handleBlur}
												onChange={targets.handleChange}
												roles={roles}
												type={type}
												value={targets.state.value}
											/>
										</EntryRow>
									)}
								</SubField>
							)}
						</SubField>
					) : (
						[]
					),
				)}
			</EntryList>
		</>
	);
}

function TargetSelector({ channels, roles, type, ...props }: TargetSelectorProps) {
	if (type === XpMultiplierType.Role) {
		return <RoleSelector {...props} roles={roles} />;
	}

	return <ChannelSelector {...props} channels={channels} />;
}

interface TargetSelectorProps extends SelectorProps {
	readonly channels: Channel[];
	readonly roles: Role[];
	readonly type: XpMultiplierType;
}

interface TargetMultipliersProps {
	readonly channels: Channel[];
	readonly field: AnyFieldApi;
	readonly premium: boolean;
	readonly roles: Role[];
	readonly type: XpMultiplierType;
}
