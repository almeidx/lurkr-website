import type { AnyFieldApi } from "@tanstack/react-form";
import { useState } from "react";
import { DocsBubble } from "@/components/dashboard/DocsBubble.tsx";
import { EntryList, EntryRow } from "@/components/dashboard/EntryList.tsx";
import { fieldAria, FieldError } from "@/components/dashboard/FieldError.tsx";
import { Input } from "@/components/dashboard/Input.tsx";
import { Label } from "@/components/dashboard/Label.tsx";
import { RoleSelector } from "@/components/dashboard/RoleSelector.tsx";
import { SubField } from "@/components/dashboard/SubField.tsx";
import { Toggle } from "@/components/Toggle.tsx";
import {
	limitFor,
	limitLabel,
	MAX_XP_ROLE_REWARD_LEVEL,
	MIN_XP_ROLE_REWARD_LEVEL,
	PREMIUM_LIMITS,
} from "@/lib/guild-config.ts";
import type { Role } from "@/lib/guild.ts";
import type { Snowflake } from "@/utils/discord-cdn.ts";
import type { RoleRewardValues } from "./-schema.ts";

/**
 * The role rewards of `field` (`RoleRewardValues[]`, bound with `mode="array"`), each edited in place. A new one is
 * added empty, after the others: they are saved in order of level.
 */
export function LevelingRoleRewards({ field, premium, roles }: LevelingRoleRewardsProps) {
	const [addedId, setAddedId] = useState<string | null>(null);

	const roleRewards: RoleRewardValues[] = field.state.value;
	const maxRoles = limitFor("xpRoleRewardRoles", premium);

	function handleAdd() {
		const id = crypto.randomUUID();

		field.pushValue({ id, level: "", roleIds: [], stack: true } satisfies RoleRewardValues);
		setAddedId(id);
	}

	return (
		<>
			<Label sub={limitLabel("xpRoleRewardRoles", "roles per level")}>Manage your role rewards…</Label>

			<EntryList
				addLabel="Add role reward"
				emptyText="No role rewards yet. Add one to give members a role when they reach a level."
				max={limitFor("xpRoleRewards", premium)}
				onAdd={handleAdd}
				premiumMax={premium ? undefined : PREMIUM_LIMITS.xpRoleRewards.premium}
				unit="role rewards"
				used={roleRewards.length}
			>
				{roleRewards.map(({ id }, index) => (
					<RoleRewardRow
						id={id}
						isNew={id === addedId}
						key={id}
						maxRoles={maxRoles}
						name={`${field.name}[${index}]`}
						onRemove={() => field.removeValue(index)}
						roles={roles}
					/>
				))}
			</EntryList>

			<FieldError field={field} />
		</>
	);
}

/** A role reward, with the errors of its level and roles under it. */
function RoleRewardRow({ id, isNew, maxRoles, name, onRemove, roles }: RoleRewardRowProps) {
	return (
		<SubField<string> name={`${name}.level`}>
			{(level) => (
				<SubField<Snowflake[]> name={`${name}.roleIds`}>
					{(roleIds) => (
						<EntryRow
							errors={
								<>
									<FieldError field={level} />
									<FieldError field={roleIds} />
								</>
							}
							extras={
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
							}
							onRemove={onRemove}
							removeLabel={
								level.state.value ? `Remove the level ${level.state.value} role reward` : "Remove the new role reward"
							}
							value={
								<Input
									{...fieldAria(level)}
									aria-label="Level"
									// oxlint-disable-next-line jsx-a11y/no-autofocus -- the row was just added to be filled in
									autoFocus={isNew}
									id={`role-reward-level-${id}`}
									inputMode="numeric"
									max={MAX_XP_ROLE_REWARD_LEVEL}
									min={MIN_XP_ROLE_REWARD_LEVEL}
									onBlur={level.handleBlur}
									onChange={level.handleChange}
									placeholder="e.g. 5"
									prefix="Level"
									type="number"
									value={level.state.value}
								/>
							}
							valueClassName="sm:w-36"
						>
							<RoleSelector
								{...fieldAria(roleIds)}
								aria-label={level.state.value ? `Roles rewarded at level ${level.state.value}` : "Roles rewarded"}
								inputId={`role-reward-roles-${id}`}
								max={maxRoles}
								onBlur={roleIds.handleBlur}
								onChange={roleIds.handleChange}
								roles={roles}
								value={roleIds.state.value}
							/>
						</EntryRow>
					)}
				</SubField>
			)}
		</SubField>
	);
}

interface RoleRewardRowProps {
	readonly id: string;
	/** Whether the row was just added: its level is then where the typing goes. */
	readonly isNew: boolean;
	readonly maxRoles: number;
	/** The name of the role reward's field, e.g. `xpRoleRewards[2]`. */
	readonly name: string;
	onRemove(): void;
	readonly roles: Role[];
}

interface LevelingRoleRewardsProps {
	readonly field: AnyFieldApi;
	readonly premium: boolean;
	readonly roles: Role[];
}
