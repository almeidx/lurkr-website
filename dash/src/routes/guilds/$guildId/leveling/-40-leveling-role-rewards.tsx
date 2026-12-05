import { Button } from "@heroui/react";
import { useState } from "react";
import Plus from "~icons/gravity-ui/plus";
import { DocsBubble } from "@/components/dashboard/DocsBubble.tsx";
import { Input } from "@/components/dashboard/Input.tsx";
import { Label } from "@/components/dashboard/Label.tsx";
import { RemoveButton } from "@/components/dashboard/RemoveButton.tsx";
import { RoleSelector } from "@/components/dashboard/RoleSelector.tsx";
import { Text } from "@/components/dashboard/Text.tsx";
import { Toggle } from "@/components/Toggle.tsx";
import { limitFor, limitLabel, MAX_XP_ROLE_REWARD_LEVEL, MIN_XP_ROLE_REWARD_LEVEL } from "@/lib/guild-config.ts";
import type { Role, XpRoleReward } from "@/lib/guild.ts";
import type { SettingField } from "@/lib/setting-field.ts";
import { existingIds } from "@/utils/existing-ids.ts";
import { mapRoleIdsToRoles } from "@/utils/map-role-ids-to-roles.ts";

/** Role ids of deleted roles aren't shown, so they aren't saved either. */
function withExistingRoles(roleRewards: XpRoleReward[], roles: Role[]): XpRoleReward[] {
	return roleRewards.map((roleReward) => ({
		...roleReward,
		roleIds: existingIds(roleReward.roleIds, roles),
	}));
}

export function LevelingRoleRewards({ defaultRoleRewards, premium, roles }: LevelingRoleRewardsProps) {
	const [roleRewards, setRoleRewards] = useState(() => withExistingRoles(defaultRoleRewards, roles));
	const [newRoles, setNewRoles] = useState<readonly Role[]>([]);
	// Changed by every added role reward, for the picker of the next one to start empty as `newRoles` does
	const [newRolesKey, setNewRolesKey] = useState(0);
	const [newLevel, setNewLevel] = useState("");

	const maxRoleRewards = limitFor("xpRoleRewards", premium);
	const maxRoleRewardRoles = limitFor("xpRoleRewardRoles", premium);

	const isDuplicate = roleRewards.some((roleReward) => roleReward.level === Number.parseInt(newLevel, 10));

	const [prevDefaultRoleRewards, setPrevDefaultRoleRewards] = useState(defaultRoleRewards);
	if (prevDefaultRoleRewards !== defaultRoleRewards) {
		setPrevDefaultRoleRewards(defaultRoleRewards);
		setRoleRewards(withExistingRoles(defaultRoleRewards, roles));
	}

	function handleCreateRoleReward() {
		const level = Number.parseInt(newLevel, 10);
		const roleIds = newRoles.map(({ id }) => id);

		if (
			isDuplicate ||
			Number.isNaN(level) ||
			level < MIN_XP_ROLE_REWARD_LEVEL ||
			level > MAX_XP_ROLE_REWARD_LEVEL ||
			roleIds.length === 0 ||
			roleIds.length > maxRoleRewardRoles ||
			roleRewards.length >= maxRoleRewards
		) {
			return;
		}

		setRoleRewards((prev) =>
			[...prev, { id: crypto.randomUUID(), level, roleIds, stack: true }].sort((a, b) => a.level - b.level),
		);

		setNewRoles([]);
		setNewRolesKey((key) => key + 1);
		setNewLevel("");
	}

	function handleUpdateRoleReward(updated: XpRoleReward) {
		setRoleRewards((prev) => prev.map((roleReward) => (roleReward.id === updated.id ? updated : roleReward)));
	}

	function handleDeleteRoleReward(id: string) {
		setRoleRewards((prev) => prev.filter((roleReward) => roleReward.id !== id));
	}

	return (
		<>
			<input name={"xpRoleRewards" satisfies SettingField} type="hidden" value={JSON.stringify(roleRewards)} />

			<Label htmlFor="newXpRoleRewardLevel" sub={limitLabel("xpRoleRewardRoles", "roles per level")}>
				Create your role rewards…
			</Label>

			<div className="flex flex-wrap items-center gap-3">
				<Text htmlFor="role-rewards-sel">Select your role: </Text>

				<RoleSelector
					defaultValues={[]}
					aria-label="Roles of the new role reward"
					inputId="role-rewards-sel"
					key={newRolesKey}
					max={maxRoleRewardRoles}
					onChange={(newRoles) => setNewRoles(newRoles)}
					roles={roles}
				/>

				<Text htmlFor="newXpRoleRewardLevel">and the level to reward it at: </Text>

				<Input
					id="newXpRoleRewardLevel"
					max={MAX_XP_ROLE_REWARD_LEVEL}
					min={MIN_XP_ROLE_REWARD_LEVEL}
					name={null}
					onChange={(event) => setNewLevel(event.target.value)}
					placeholder="Enter a level…"
					type="number"
					value={newLevel}
				/>

				<Button
					aria-label="Add role reward"
					isDisabled={roleRewards.length >= maxRoleRewards || !newRoles.length || !newLevel || isDuplicate}
					isIconOnly
					onPress={handleCreateRoleReward}
					variant="primary"
				>
					<Plus />
				</Button>
			</div>

			{roleRewards.length ? (
				<>
					<Label sub={limitLabel("xpRoleRewards", "rewards total")}>Manage your role rewards…</Label>

					{roleRewards.map((roleReward) => (
						<RoleRewardDisplay
							key={roleReward.id}
							maxRoles={maxRoleRewardRoles}
							onChange={handleUpdateRoleReward}
							onDelete={handleDeleteRoleReward}
							roleReward={roleReward}
							roles={roles}
						/>
					))}
				</>
			) : null}
		</>
	);
}

function RoleRewardDisplay({ maxRoles, onChange, onDelete, roleReward, roles }: RoleRewardDisplayProps) {
	const { id, level, roleIds, stack } = roleReward;

	return (
		<div className="flex flex-wrap items-center gap-4">
			<RemoveButton aria-label={`Remove the level ${level} role reward`} onPress={() => onDelete(id)}>
				{level}
			</RemoveButton>

			<div className="flex items-center gap-2">
				<Toggle
					aria-label="Stack"
					checked={stack}
					onChange={(newStack) => onChange({ ...roleReward, stack: newStack })}
				/>

				<span className="text-sm text-muted">Stack</span>

				<DocsBubble
					path="/guides/leveling-automation#stacking-role-rewards"
					tooltip="When disabled, members will lose this role reward if they earn a higher level role reward"
				/>
			</div>

			<RoleSelector
				defaultValues={mapRoleIdsToRoles(roleIds, roles)}
				aria-label={`Roles rewarded at level ${level}`}
				inputId={`role-rewards-${id}`}
				max={maxRoles}
				onChange={(newRoles) => onChange({ ...roleReward, roleIds: newRoles.map((role) => role.id) })}
				roles={roles}
			/>
		</div>
	);
}

interface RoleRewardDisplayProps {
	readonly maxRoles: number;
	onChange(roleReward: XpRoleReward): void;
	onDelete(id: string): void;
	readonly roleReward: XpRoleReward;
	readonly roles: Role[];
}

interface LevelingRoleRewardsProps {
	readonly defaultRoleRewards: XpRoleReward[];
	readonly premium: boolean;
	readonly roles: Role[];
}
