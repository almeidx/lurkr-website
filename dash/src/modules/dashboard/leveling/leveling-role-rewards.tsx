import type { AnyFieldApi } from "@tanstack/react-form";
import { memo } from "react";
import { DocsBubble } from "@/components/docs-bubble.tsx";
import { EntryList, EntryRow, type ListedEntry } from "@/components/form/entry-list.tsx";
import { fieldAria, FieldError, selectionProps } from "@/components/form/field-error.tsx";
import { Input } from "@/components/form/input.tsx";
import { Label } from "@/components/form/label.tsx";
import { SubField } from "@/components/form/sub-field.tsx";
import { Toggle } from "@/components/form/toggle.tsx";
import type { XpRoleReward } from "@/modules/dashboard/api-types.ts";
import { InactiveEntryList, InactiveEntryRow } from "@/modules/dashboard/inactive-entry-list.tsx";
import {
	inactiveCounts,
	type InactiveItem,
	InactiveList,
	InactiveTags,
	InactiveWarning,
	useIsLoadedValue,
} from "@/modules/dashboard/inactive-list.tsx";
import { withInactiveItems } from "@/modules/dashboard/inactive-settings.ts";
import { MIN_XP_ROLE_REWARD_LEVEL } from "@/modules/dashboard/leveling/limits.ts";
import type { RoleRewardValues } from "@/modules/dashboard/leveling/schema.ts";
import { limitFor, limitLabel, PREMIUM_LIMITS } from "@/modules/dashboard/limits.ts";
import { roleItem, RoleSelector } from "@/modules/dashboard/role-selector.tsx";
import { MAX_LEVEL } from "@/modules/xp/xp-curve.ts";
import type { Role } from "@/utils/discord.ts";
import type { Snowflake } from "@/utils/snowflake.ts";

/** A role reward, with its inactive roles and the errors of its level and roles under it. */
function RoleRewardRow({
	id,
	inactiveRoleIds,
	index,
	isNew,
	maxRoles,
	name,
	onInactiveChange,
	onRemove,
	roleTag,
	roles,
}: RoleRewardRowProps) {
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
							onRemove={() => onRemove(index)}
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
							<div className="flex flex-col gap-2">
								<RoleSelector
									{...selectionProps(roleIds)}
									aria-label={level.state.value ? `Roles rewarded at level ${level.state.value}` : "Roles rewarded"}
									inputId={`role-reward-roles-${id}`}
									max={maxRoles}
									roles={roles}
								/>

								<InactiveList
									item={roleTag}
									onChange={(remaining) =>
										onInactiveChange((rewards) => withInactiveItems(rewards, id, "roleIds", remaining))
									}
									value={inactiveRoleIds ?? []}
								/>
							</div>
						</EntryRow>
					)}
				</SubField>
			)}
		</SubField>
	);
}

const MemoizedRoleRewardRow = memo(RoleRewardRow);

/**
 * The role rewards of `field` (`RoleRewardValues[]`, bound with `mode="array"`), each edited in place. A new one is
 * added empty, after the others: they are saved in order of level.
 *
 * The form's `inactive.xpRoleRewards` holds the inactive ones: the inactive roles of a saved role reward are shown
 * under its roles, and the wholly inactive role rewards under the list.
 */
export function LevelingRoleRewards({ field, premium, roles, savedIds }: LevelingRoleRewardsProps) {
	const maxRoles = limitFor("xpRoleRewardRoles", premium);
	const roleTag = roleItem(roles);

	return (
		<SubField<XpRoleReward[]> name="inactive.xpRoleRewards">
			{(inactive) => {
				const inactiveRewards = inactive.state.value;
				const wholly = inactiveRewards.filter((reward) => !savedIds.includes(reward.id));
				const inactiveRoleCount = inactiveRewards.reduce(
					(count, reward) => (savedIds.includes(reward.id) ? count + reward.roleIds.length : count),
					0,
				);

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
							{(entry) => (
								<MemoizedRoleRewardRow
									{...entry}
									inactiveRoleIds={
										savedIds.includes(entry.id)
											? inactiveRewards.find((reward) => reward.id === entry.id)?.roleIds
											: undefined
									}
									maxRoles={maxRoles}
									onInactiveChange={inactive.handleChange}
									roleTag={roleTag}
									roles={roles}
								/>
							)}
						</EntryList>

						<FieldError field={field} />

						<InactiveEntryList>
							{wholly.map((reward) => (
								<InactiveEntryRow
									key={reward.id}
									onRemove={() => inactive.handleChange(inactiveRewards.filter(({ id }) => id !== reward.id))}
									removeLabel={`Remove the inactive level ${reward.level} role reward`}
									value={`Level ${reward.level}`}
									valueClassName="sm:w-36"
								>
									<InactiveTags
										aria-label={`Roles rewarded at level ${reward.level}`}
										item={roleTag}
										value={reward.roleIds}
									/>
								</InactiveEntryRow>
							))}
						</InactiveEntryList>

						<InactiveRewardsWarning
							field={field}
							values={inactiveCounts([wholly.length, "role reward"], [inactiveRoleCount, "role"])}
						/>
					</>
				);
			}}
		</SubField>
	);
}

/** Warns while `field` (`RoleRewardValues[]`, bound in array mode) holds a change that would delete its inactive values. */
function InactiveRewardsWarning({ field, values }: InactiveRewardsWarningProps) {
	const isLoaded = useIsLoadedValue(field);

	return isLoaded ? null : <InactiveWarning values={values} />;
}

interface InactiveRewardsWarningProps {
	readonly field: AnyFieldApi;
	/** The inactive values, as `inactiveCounts` lists them. */
	readonly values: string;
}

interface RoleRewardRowProps extends ListedEntry {
	/** The role reward's inactive roles. */
	readonly inactiveRoleIds: readonly Snowflake[] | undefined;
	readonly maxRoles: number;
	/** Updates the form's inactive role rewards. */
	onInactiveChange(update: (rewards: XpRoleReward[]) => XpRoleReward[]): void;
	roleTag(id: string): InactiveItem;
	readonly roles: Role[];
}

interface LevelingRoleRewardsProps {
	readonly field: AnyFieldApi;
	readonly premium: boolean;
	readonly roles: Role[];
	/** The ids of the saved role rewards. An inactive role reward with another id is wholly inactive. */
	readonly savedIds: readonly string[];
}
