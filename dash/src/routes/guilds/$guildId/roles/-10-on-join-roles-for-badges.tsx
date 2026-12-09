import { Button, Label as HeroLabel, ListBox, Select } from "@heroui/react";
import type { AnyFieldApi } from "@tanstack/react-form";
import { useState } from "react";
import Plus from "~icons/gravity-ui/plus";
import { fieldAria, FieldError } from "@/components/dashboard/FieldError.tsx";
import { Label } from "@/components/dashboard/Label.tsx";
import { RemoveButton } from "@/components/dashboard/RemoveButton.tsx";
import { RoleSelector } from "@/components/dashboard/RoleSelector.tsx";
import { SubField } from "@/components/dashboard/SubField.tsx";
import { Text } from "@/components/dashboard/Text.tsx";
import { MAX_AUTO_ROLE_FLAG_ROLES, MAX_AUTO_ROLE_FLAGS } from "@/lib/guild-config.ts";
import type { AutoRoleFlag, Role } from "@/lib/guild.ts";
import type { Snowflake } from "@/utils/discord-cdn.ts";
import { BadgeInfo, UserFlags } from "@/utils/user-flags.ts";

function isUserFlag(value: number): value is UserFlags {
	return value in BadgeInfo;
}

/** The badges' roles of `field` (`AutoRoleFlag[]`, bound in array mode): a new one is picked, then appended. */
export function OnJoinRolesForBadges({ field, roles }: OnJoinRolesForBadgesProps) {
	const autoRoleFlags: AutoRoleFlag[] = field.state.value;
	const [newRoleIds, setNewRoleIds] = useState<Snowflake[]>([]);
	const [flag, setFlag] = useState(UserFlags.ActiveDeveloper.toString());

	function handleCreate() {
		const flagId = Number.parseInt(flag, 10);

		if (!isUserFlag(flagId)) {
			return;
		}

		// From the current rows: in array mode this component isn't rendered again when the roles of one change
		field.handleChange((current: AutoRoleFlag[]) =>
			[...current, { flagId, id: crypto.randomUUID(), roleIds: newRoleIds }].sort((a, b) => a.flagId - b.flagId),
		);

		setNewRoleIds([]);
		setFlag(UserFlags.ActiveDeveloper.toString());
	}

	return (
		<>
			<div className="flex flex-wrap items-center gap-3">
				<Text htmlFor="role-selector">Select your roles: </Text>

				<RoleSelector
					aria-label="Roles of the new badge"
					inputId="role-selector"
					max={MAX_AUTO_ROLE_FLAG_ROLES}
					onChange={setNewRoleIds}
					roles={roles}
					value={newRoleIds}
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

			<FieldError field={field} />

			{autoRoleFlags.length ? (
				<>
					<Label sub={`Max. ${MAX_AUTO_ROLE_FLAG_ROLES} roles`}>Manage your Badge-specific roles…</Label>

					{autoRoleFlags.map(({ flagId, id }, index) => {
						const badgeInfo = BadgeInfo[flagId];

						return (
							<SubField<Snowflake[]> key={id} name={`${field.name}[${index}].roleIds`}>
								{(roleIds) => (
									<div className="flex flex-col gap-2">
										<div className="flex items-center gap-4">
											<RemoveButton
												aria-label={`Remove the ${badgeInfo.name} badge roles`}
												onPress={() => field.removeValue(index)}
											>
												<img alt="" height={22} src={badgeInfo.icon} width={22} />
											</RemoveButton>

											<RoleSelector
												{...fieldAria(roleIds)}
												aria-label={`Roles of the ${badgeInfo.name} badge`}
												inputId={`on-join-roles-for-badges-${id}`}
												max={MAX_AUTO_ROLE_FLAG_ROLES}
												onBlur={roleIds.handleBlur}
												onChange={roleIds.handleChange}
												roles={roles}
												value={roleIds.state.value}
											/>
										</div>

										<FieldError field={roleIds} />
									</div>
								)}
							</SubField>
						);
					})}
				</>
			) : null}
		</>
	);
}

interface OnJoinRolesForBadgesProps {
	readonly field: AnyFieldApi;
	readonly roles: Role[];
}
