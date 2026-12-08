import { Button } from "@heroui/react";
import type { AnyFieldApi } from "@tanstack/react-form";
import { useState } from "react";
import Plus from "~icons/gravity-ui/plus";
import { DocsBubble } from "@/components/dashboard/DocsBubble.tsx";
import { fieldAria, FieldError } from "@/components/dashboard/FieldError.tsx";
import { Input } from "@/components/dashboard/Input.tsx";
import { Label } from "@/components/dashboard/Label.tsx";
import { RemoveButton } from "@/components/dashboard/RemoveButton.tsx";
import { RoleSelector } from "@/components/dashboard/RoleSelector.tsx";
import { SubField } from "@/components/dashboard/SubField.tsx";
import { Text } from "@/components/dashboard/Text.tsx";
import { Toggle } from "@/components/Toggle.tsx";
import { limitFor, limitLabel, MAX_XP_ROLE_REWARD_LEVEL, MIN_XP_ROLE_REWARD_LEVEL } from "@/lib/guild-config.ts";
import type { Role } from "@/lib/guild.ts";
import type { Snowflake } from "@/utils/discord-cdn.ts";
import type { RoleRewardValues } from "./-schema.ts";

/** The role rewards of `field` (`RoleRewardValues[]`, bound with `mode="array"`), in order of level. */
export function LevelingRoleRewards({ field, premium, roles }: LevelingRoleRewardsProps) {
	const [newRoleIds, setNewRoleIds] = useState<string[]>([]);
	const [newLevel, setNewLevel] = useState("");

	const roleRewards: RoleRewardValues[] = field.state.value;
	const maxRoleRewards = limitFor("xpRoleRewards", premium);
	const maxRoleRewardRoles = limitFor("xpRoleRewardRoles", premium);

	const isDuplicate = roleRewards.some((roleReward) => Number(roleReward.level) === Number(newLevel));

	function handleCreateRoleReward() {
		// Added as typed: a level out of range is reported under its row
		const index = roleRewards.findIndex((roleReward) => Number(roleReward.level) > Number(newLevel));
		const roleReward: RoleRewardValues = { id: crypto.randomUUID(), level: newLevel, roleIds: newRoleIds, stack: true };

		if (index === -1) {
			field.pushValue(roleReward);
		} else {
			field.insertValue(index, roleReward);
		}

		setNewRoleIds([]);
		setNewLevel("");
	}

	return (
		<>
			<Label htmlFor="newXpRoleRewardLevel" sub={limitLabel("xpRoleRewardRoles", "roles per level")}>
				Create your role rewards…
			</Label>

			<div className="flex flex-wrap items-center gap-3">
				<Text htmlFor="role-rewards-sel">Select your role: </Text>

				<RoleSelector
					aria-label="Roles of the new role reward"
					inputId="role-rewards-sel"
					max={maxRoleRewardRoles}
					onChange={setNewRoleIds}
					roles={roles}
					value={newRoleIds}
				/>

				<Text htmlFor="newXpRoleRewardLevel">and the level to reward it at: </Text>

				<Input
					id="newXpRoleRewardLevel"
					max={MAX_XP_ROLE_REWARD_LEVEL}
					min={MIN_XP_ROLE_REWARD_LEVEL}
					onChange={setNewLevel}
					placeholder="Enter a level…"
					type="number"
					value={newLevel}
				/>

				<Button
					aria-label="Add role reward"
					isDisabled={roleRewards.length >= maxRoleRewards || !newRoleIds.length || !newLevel || isDuplicate}
					isIconOnly
					onPress={handleCreateRoleReward}
					variant="primary"
				>
					<Plus />
				</Button>
			</div>

			<FieldError field={field} />

			{roleRewards.length ? (
				<>
					<Label sub={limitLabel("xpRoleRewards", "rewards total")}>Manage your role rewards…</Label>

					{roleRewards.map(({ id }, index) => (
						<RoleRewardRow
							id={id}
							key={id}
							maxRoles={maxRoleRewardRoles}
							name={`${field.name}[${index}]`}
							onDelete={() => field.removeValue(index)}
							roles={roles}
						/>
					))}
				</>
			) : null}
		</>
	);
}

/** A role reward, edited in place, with the errors of its level and roles under it. */
function RoleRewardRow({ id, maxRoles, name, onDelete, roles }: RoleRewardRowProps) {
	return (
		<SubField<string> name={`${name}.level`}>
			{(level) => (
				<SubField<Snowflake[]> name={`${name}.roleIds`}>
					{(roleIds) => (
						<div className="flex flex-col gap-2">
							<div className="flex flex-wrap items-center gap-4">
								<RemoveButton aria-label={`Remove the level ${level.state.value} role reward`} onPress={onDelete}>
									{level.state.value}
								</RemoveButton>

								<SubField<boolean> name={`${name}.stack`}>
									{(stack) => (
										<div className="flex items-center gap-2">
											<Toggle
												aria-label="Stack"
												checked={stack.state.value}
												onBlur={stack.handleBlur}
												onChange={stack.handleChange}
											/>

											<span className="text-sm text-muted">Stack</span>

											<DocsBubble
												path="/guides/leveling-automation#stacking-role-rewards"
												tooltip="When disabled, members will lose this role reward if they earn a higher level role reward"
											/>
										</div>
									)}
								</SubField>

								<RoleSelector
									{...fieldAria(roleIds)}
									aria-label={`Roles rewarded at level ${level.state.value}`}
									inputId={`role-rewards-${id}`}
									max={maxRoles}
									onBlur={roleIds.handleBlur}
									onChange={roleIds.handleChange}
									roles={roles}
									value={roleIds.state.value}
								/>
							</div>

							<FieldError field={level} />
							<FieldError field={roleIds} />
						</div>
					)}
				</SubField>
			)}
		</SubField>
	);
}

interface RoleRewardRowProps {
	readonly id: string;
	readonly maxRoles: number;
	/** The name of the role reward's field, e.g. `xpRoleRewards[2]`. */
	readonly name: string;
	onDelete(): void;
	readonly roles: Role[];
}

interface LevelingRoleRewardsProps {
	readonly field: AnyFieldApi;
	readonly premium: boolean;
	readonly roles: Role[];
}
