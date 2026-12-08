import type { AnyFieldApi } from "@tanstack/react-form";
import { useState } from "react";
import Plus from "~icons/gravity-ui/plus";
import { ChannelSelector } from "@/components/dashboard/ChannelSelector.tsx";
import { FieldError, fieldErrorId } from "@/components/dashboard/FieldError.tsx";
import { Input } from "@/components/dashboard/Input.tsx";
import { Label } from "@/components/dashboard/Label.tsx";
import type { SelectorProps } from "@/components/dashboard/MultiSelect.tsx";
import { RemoveButton } from "@/components/dashboard/RemoveButton.tsx";
import { RoleSelector } from "@/components/dashboard/RoleSelector.tsx";
import { SubField } from "@/components/dashboard/SubField.tsx";
import { Text } from "@/components/dashboard/Text.tsx";
import { limitFor, limitLabel, MAX_XP_MULTIPLIER_VALUE, MIN_XP_MULTIPLIER_VALUE } from "@/lib/guild-config.ts";
import { type Channel, type Role, type XpMultiplier, XpMultiplierType } from "@/lib/guild.ts";
import type { Snowflake } from "@/utils/discord-cdn.ts";
import { CreateMultiplierButton } from "./-create-multiplier-button.tsx";

const TARGET_NAMES = {
	[XpMultiplierType.Channel]: { plural: "channels", singular: "channel" },
	[XpMultiplierType.Role]: { plural: "roles", singular: "role" },
} as const;

/**
 * The multipliers of `type` in `field` (`XpMultiplier[]` of both types, bound in array mode): a new one is picked, then
 * added in order of its value.
 */
export function TargetMultipliers({ channels, field, premium, roles, type }: TargetMultipliersProps) {
	const multipliers: XpMultiplier[] = field.state.value;
	const [newTargets, setNewTargets] = useState<Snowflake[]>([]);
	const [newMultiplier, setNewMultiplier] = useState("");

	const existingMultiplierValues = multipliers.flatMap(({ multiplier, type: multiplierType }) =>
		multiplierType === type ? multiplier : [],
	);
	const hasMultipliers = existingMultiplierValues.length > 0;
	const maxMultipliers = limitFor("xpMultipliers", premium);
	const maxTargets = limitFor("xpMultiplierTargets", premium);
	const { plural: targetName, singular: targetNoun } = TARGET_NAMES[type];

	function handleCreateMultiplier() {
		const multiplier = Number.parseFloat(newMultiplier);
		const index = multipliers.findIndex((existing) => existing.multiplier > multiplier);

		// A value out of range is still added, for the schema to report it under its row
		field.insertValue(index === -1 ? multipliers.length : index, {
			id: crypto.randomUUID(),
			multiplier,
			targets: newTargets,
			type,
		} satisfies XpMultiplier);

		setNewTargets([]);
		setNewMultiplier("");
	}

	return (
		<>
			<div className="flex flex-wrap items-center gap-3">
				<Text htmlFor={`${targetNoun}-selector`}>Select your {targetName}:</Text>

				<TargetSelector
					aria-label={`New multiplier ${targetName}`}
					channels={channels}
					inputId={`${targetNoun}-selector`}
					max={maxTargets}
					onChange={setNewTargets}
					roles={roles}
					type={type}
					value={newTargets}
				/>

				<Text htmlFor={`new-${targetNoun}-multiplier`}>and the multiplier to apply to them:</Text>

				<Input
					id={`new-${targetNoun}-multiplier`}
					max={MAX_XP_MULTIPLIER_VALUE}
					min={MIN_XP_MULTIPLIER_VALUE}
					onChange={setNewMultiplier}
					placeholder="Enter a multiplier…"
					step={MIN_XP_MULTIPLIER_VALUE}
					type="number"
					value={newMultiplier}
				/>

				<CreateMultiplierButton
					existingMultiplierValues={existingMultiplierValues}
					handleCreateMultiplier={handleCreateMultiplier}
					maxMultipliers={maxMultipliers}
					multiplierCount={multipliers.length}
					newMultiplier={newMultiplier}
					newTargets={newTargets}
				>
					<Plus />
				</CreateMultiplierButton>
			</div>

			{hasMultipliers ? (
				<>
					<Label sub={limitLabel("xpMultiplierTargets", `${targetName} total`)}>
						Manage your {targetNoun} multipliers…
					</Label>

					{multipliers.map(({ id, multiplier, type: multiplierType }, index) =>
						multiplierType === type ? (
							<SubField<number> key={id} name={`${field.name}[${index}].multiplier`}>
								{(value) => (
									<SubField<Snowflake[]> name={`${field.name}[${index}].targets`}>
										{(targets) => (
											<div className="flex flex-col gap-2">
												<div className="flex items-center gap-4">
													<RemoveButton
														aria-label={`Remove the ${multiplier}x ${targetNoun} multiplier`}
														onPress={() => field.removeValue(index)}
													>
														{multiplier}
													</RemoveButton>

													<TargetSelector
														{...rowAria(value, targets)}
														aria-label={`${multiplier}x multiplier ${targetName}`}
														channels={channels}
														inputId={`${targetNoun}-multipliers-${id}`}
														max={maxTargets}
														onBlur={targets.handleBlur}
														onChange={targets.handleChange}
														roles={roles}
														type={type}
														value={targets.state.value}
													/>
												</div>

												<FieldError field={value} />
												<FieldError field={targets} />
											</div>
										)}
									</SubField>
								)}
							</SubField>
						) : null,
					)}
				</>
			) : null}
		</>
	);
}

/** The row's value can't be edited, only removed, so the targets' picker is what its errors describe. */
function rowAria(...fields: AnyFieldApi[]) {
	const invalid = fields.filter((field) => !field.state.meta.isValid);

	return {
		"aria-describedby": invalid.length ? invalid.map(fieldErrorId).join(" ") : undefined,
		"aria-invalid": invalid.length > 0 || undefined,
	};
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
