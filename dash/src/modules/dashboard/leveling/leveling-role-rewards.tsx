import type { AnyFieldApi } from "@tanstack/react-form";
import { DocsBubble } from "@/components/docs-bubble.tsx";
import { EntryList, EntryRow, type ListedEntry } from "@/components/form/entry-list.tsx";
import { fieldAria, FieldError } from "@/components/form/field-error.tsx";
import { Input } from "@/components/form/input.tsx";
import { Label } from "@/components/form/label.tsx";
import { selectionProps } from "@/components/form/multi-select.tsx";
import { SubField } from "@/components/form/sub-field.tsx";
import { Toggle } from "@/components/form/toggle.tsx";
import { MIN_XP_ROLE_REWARD_LEVEL } from "@/modules/dashboard/leveling/limits.ts";
import type { RoleRewardValues } from "@/modules/dashboard/leveling/schema.ts";
import { limitFor, limitLabel, PREMIUM_LIMITS } from "@/modules/dashboard/limits.ts";
import { RoleSelector } from "@/modules/dashboard/role-selector.tsx";
import { MAX_LEVEL } from "@/modules/xp-curve/xp-curve.ts";
import type { Role } from "@/utils/discord.ts";
import type { Snowflake } from "@/utils/snowflake.ts";

/**
 * The role rewards of `field` (`RoleRewardValues[]`, bound with `mode="array"`), each edited in place. A new one is
 * added empty, after the others: they are saved in order of level.
 */
export function LevelingRoleRewards({ field, premium, roles }: LevelingRoleRewardsProps) {
	const maxRoles = limitFor("xpRoleRewardRoles", premium);

	return (
		<>
			<Label sub={limitLabel("xpRoleRewardRoles", "roles per level")}>Manage your role rewards…</Label>

			<EntryList
				addLabel="Add role reward"
				field={field}
				max={limitFor("xpRoleRewards", premium)}
				onAdd={(id) => field.pushValue({ id, level: "", roleIds: [], stack: true } satisfies RoleRewardValues)}
				premiumMax={premium ? undefined : PREMIUM_LIMITS.xpRoleRewards.premium}
				unit="role rewards"
			>
				{(entry) => <RoleRewardRow {...entry} maxRoles={maxRoles} roles={roles} />}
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
							fields={[level, roleIds]}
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
									max={MAX_LEVEL}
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
								{...selectionProps(roleIds)}
								aria-label={level.state.value ? `Roles rewarded at level ${level.state.value}` : "Roles rewarded"}
								inputId={`role-reward-roles-${id}`}
								max={maxRoles}
								roles={roles}
							/>
						</EntryRow>
					)}
				</SubField>
			)}
		</SubField>
	);
}

interface RoleRewardRowProps extends ListedEntry {
	readonly maxRoles: number;
	readonly roles: Role[];
}

interface LevelingRoleRewardsProps {
	readonly field: AnyFieldApi;
	readonly premium: boolean;
	readonly roles: Role[];
}
