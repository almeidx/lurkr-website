import { Button, Label as HeroLabel, ListBox, Select } from "@heroui/react";
import { useState } from "react";
import Plus from "~icons/gravity-ui/plus";
import { Label } from "@/components/dashboard/Label.tsx";
import { RemoveButton } from "@/components/dashboard/RemoveButton.tsx";
import { RoleSelector } from "@/components/dashboard/RoleSelector.tsx";
import { Text } from "@/components/dashboard/Text.tsx";
import { MAX_AUTO_ROLE_FLAG_ROLES, MAX_AUTO_ROLE_FLAGS } from "@/lib/guild-config.ts";
import type { AutoRoleFlag, Role } from "@/lib/guild.ts";
import type { SettingField } from "@/lib/setting-field.ts";
import type { Snowflake } from "@/utils/discord-cdn.ts";
import { existingIds } from "@/utils/existing-ids.ts";
import { mapRoleIdsToRoles } from "@/utils/map-role-ids-to-roles.ts";
import { BadgeInfo, UserFlags } from "@/utils/user-flags.ts";

function isUserFlag(value: number): value is UserFlags {
	return value in BadgeInfo;
}

export function OnJoinRolesForBadges({ defaultValues, roles }: OnJoinRolesForBadgesProps) {
	const [autoRoleFlags, setAutoRoleFlags] = useState(() =>
		defaultValues.map((autoRoleFlag) => ({
			...autoRoleFlag,
			roleIds: existingIds(autoRoleFlag.roleIds, roles),
		})),
	);
	const [newRoleIds, setNewRoleIds] = useState<Snowflake[]>([]);
	// Changed by every added badge, for the picker of the next one to start empty as `newRoleIds` does
	const [newRolesKey, setNewRolesKey] = useState(0);

	const [flag, setFlag] = useState(UserFlags.ActiveDeveloper.toString());

	function handleCreate() {
		const flagId = Number.parseInt(flag, 10);

		if (
			Number.isNaN(flagId) ||
			!isUserFlag(flagId) ||
			newRoleIds.length === 0 ||
			newRoleIds.length > MAX_AUTO_ROLE_FLAG_ROLES ||
			autoRoleFlags.length >= MAX_AUTO_ROLE_FLAGS
		) {
			return;
		}

		setAutoRoleFlags((prev) =>
			[...prev, { flagId, id: crypto.randomUUID(), roleIds: newRoleIds }].sort((a, b) => a.flagId - b.flagId),
		);

		setNewRoleIds([]);
		setNewRolesKey((key) => key + 1);
		setFlag(UserFlags.ActiveDeveloper.toString());
	}

	function handleDelete(id: string) {
		setAutoRoleFlags((prev) => prev.filter((autoRoleFlag) => autoRoleFlag.id !== id));
	}

	function handleChangeRoles(id: string, roleIds: Snowflake[]) {
		setAutoRoleFlags((prev) =>
			prev.map((autoRoleFlag) => (autoRoleFlag.id === id ? { ...autoRoleFlag, roleIds } : autoRoleFlag)),
		);
	}

	return (
		<>
			<input name={"autoRoleFlags" satisfies SettingField} type="hidden" value={JSON.stringify(autoRoleFlags)} />

			<div className="flex flex-wrap items-center gap-3">
				<Text htmlFor="role-selector">Select your roles: </Text>

				<RoleSelector
					defaultValues={[]}
					aria-label="Roles of the new badge"
					inputId="role-selector"
					key={newRolesKey}
					max={MAX_AUTO_ROLE_FLAG_ROLES}
					onChange={(newRoles) => setNewRoleIds(newRoles.map(({ id }) => id))}
					roles={roles}
				/>

				<Select
					className="contents"
					onChange={(key) => {
						if (key) setFlag(key.toString());
					}}
					value={flag}
					variant="secondary"
				>
					<HeroLabel>and the badge it will be applied on: </HeroLabel>

					<Select.Trigger className="w-72">
						<Select.Value className="flex items-center gap-2 truncate" />
						<Select.Indicator />
					</Select.Trigger>

					<Select.Popover className="w-(--trigger-width)">
						<ListBox>
							{Object.entries(BadgeInfo).map(([flag, { icon, name }]) => (
								<ListBox.Item id={flag} key={`${flag}-badge-select`} textValue={name}>
									<img alt={`${name} badge`} height={22} src={icon} width={22} />
									{name}
									<ListBox.ItemIndicator />
								</ListBox.Item>
							))}
						</ListBox>
					</Select.Popover>
				</Select>

				<Button
					aria-label="Add badge roles"
					isDisabled={autoRoleFlags.length >= MAX_AUTO_ROLE_FLAGS || !newRoleIds.length || !flag}
					isIconOnly
					onPress={handleCreate}
					variant="primary"
				>
					<Plus />
				</Button>
			</div>

			{autoRoleFlags.length ? (
				<>
					<Label sub={`Max. ${MAX_AUTO_ROLE_FLAG_ROLES} roles`}>Manage your Badge-specific roles…</Label>

					{autoRoleFlags.map(({ flagId, id, roleIds }) => {
						const badgeInfo = BadgeInfo[flagId];

						return (
							<div className="flex items-center gap-4" key={id}>
								<RemoveButton aria-label={`Remove the ${badgeInfo.name} badge roles`} onPress={() => handleDelete(id)}>
									<img alt="" height={22} src={badgeInfo.icon} width={22} />
								</RemoveButton>

								<RoleSelector
									defaultValues={mapRoleIdsToRoles(roleIds, roles)}
									aria-label={`Roles of the ${badgeInfo.name} badge`}
									inputId={`on-join-roles-for-badges-${id}`}
									max={MAX_AUTO_ROLE_FLAG_ROLES}
									onChange={(newRoles) =>
										handleChangeRoles(
											id,
											newRoles.map(({ id }) => id),
										)
									}
									roles={roles}
								/>
							</div>
						);
					})}
				</>
			) : null}
		</>
	);
}

interface OnJoinRolesForBadgesProps {
	readonly defaultValues: AutoRoleFlag[];
	readonly roles: Role[];
}
