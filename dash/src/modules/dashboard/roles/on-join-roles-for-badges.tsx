import { ListBox, Select } from "@heroui/react";
import type { AnyFieldApi } from "@tanstack/react-form";
import { memo } from "react";
import { EntryList, EntryRow, type ListedEntry } from "@/components/form/entry-list.tsx";
import { FieldError, selectionProps } from "@/components/form/field-error.tsx";
import { Label } from "@/components/form/label.tsx";
import { SubField } from "@/components/form/sub-field.tsx";
import type { AutoRoleFlag, UserFlags } from "@/modules/dashboard/api-types.ts";
import { RoleSelector } from "@/modules/dashboard/role-selector.tsx";
import { BadgeInfo } from "@/modules/dashboard/roles/badges.ts";
import { MAX_AUTO_ROLE_FLAG_ROLES, MAX_AUTO_ROLE_FLAGS } from "@/modules/dashboard/roles/limits.ts";
import type { Role } from "@/utils/discord.ts";
import type { Snowflake } from "@/utils/snowflake.ts";

/** The badges, in the order they are listed in: by name. */
const BADGES = Object.entries(BadgeInfo)
	.map(([flag, info]) => ({ ...info, flagId: Number(flag) as UserFlags }))
	.sort((a, b) => a.name.localeCompare(b.name));

/** A badge and its roles, with the errors of both under it. */
function BadgeRolesRow({ id, index, isNew, name, onRemove, roles }: BadgeRolesRowProps) {
	return (
		<SubField<UserFlags> name={`${name}.flagId`}>
			{(flagId) => (
				<SubField<Snowflake[]> name={`${name}.roleIds`}>
					{(roleIds) => {
						const badgeName = BadgeInfo[flagId.state.value].name;

						return (
							<EntryRow
								fields={[flagId, roleIds]}
								onRemove={() => onRemove(index)}
								removeLabel={`Remove the ${badgeName} badge roles`}
								value={
									<Select
										aria-label="Badge"
										// oxlint-disable-next-line jsx-a11y/no-autofocus -- the row was just added to be filled in
										autoFocus={isNew}
										fullWidth
										onBlur={flagId.handleBlur}
										onChange={(key) => {
											if (key !== null) flagId.handleChange(Number(key) as UserFlags);
										}}
										value={flagId.state.value}
										variant="secondary"
									>
										<Select.Trigger>
											<Select.Value className="flex items-center gap-2 truncate" />
											<Select.Indicator />
										</Select.Trigger>

										<Select.Popover className="min-w-(--trigger-width)">
											<ListBox>
												{BADGES.map(({ flagId: id, icon, name }) => (
													<ListBox.Item id={id} key={id} textValue={name}>
														<img alt="" height={22} src={icon} width={22} />
														{name}
														<ListBox.ItemIndicator />
													</ListBox.Item>
												))}
											</ListBox>
										</Select.Popover>
									</Select>
								}
								valueClassName="sm:w-64"
							>
								<RoleSelector
									{...selectionProps(roleIds)}
									aria-label={`Roles of the ${badgeName} badge`}
									inputId={`on-join-roles-for-badges-${id}`}
									max={MAX_AUTO_ROLE_FLAG_ROLES}
									roles={roles}
								/>
							</EntryRow>
						);
					}}
				</SubField>
			)}
		</SubField>
	);
}

const MemoizedBadgeRolesRow = memo(BadgeRolesRow);

/**
 * The badges' roles of `field` (`AutoRoleFlag[]`, bound in array mode), each edited in place. A new one is added for
 * the first badge that has no roles yet.
 */
export function OnJoinRolesForBadges({ field, roles }: OnJoinRolesForBadgesProps) {
	function handleAdd(id: string) {
		// From the current rows: in array mode this component isn't rendered again when the badge of one changes
		field.handleChange((current: AutoRoleFlag[]) => {
			const unused = BADGES.find(({ flagId }) => current.every((autoRoleFlag) => autoRoleFlag.flagId !== flagId));

			return [...current, { flagId: (unused ?? BADGES[0]!).flagId, id, roleIds: [] }];
		});
	}

	return (
		<>
			<Label sub={`Max. ${MAX_AUTO_ROLE_FLAG_ROLES} roles per badge`}>Manage your Badge-specific roles…</Label>

			<EntryList addLabel="Add badge" field={field} max={MAX_AUTO_ROLE_FLAGS} onAdd={handleAdd} unit="badges">
				{(entry) => <MemoizedBadgeRolesRow {...entry} roles={roles} />}
			</EntryList>

			<FieldError field={field} />
		</>
	);
}

interface BadgeRolesRowProps extends ListedEntry {
	readonly roles: Role[];
}

interface OnJoinRolesForBadgesProps {
	readonly field: AnyFieldApi;
	readonly roles: Role[];
}
