import type { AnyFieldApi } from "@tanstack/react-form";
import { FieldError } from "@/components/form/field-error.tsx";
import { Label } from "@/components/form/label.tsx";
import { selectionProps } from "@/components/form/multi-select.tsx";
import { RoleSelector } from "@/modules/dashboard/role-selector.tsx";
import { MAX_MENTION_COOLDOWN_ROLES } from "@/modules/dashboard/roles/limits.ts";
import type { Role } from "@/utils/discord.ts";

export function MentionCooldownRoles({ field, roles }: MentionCooldownRolesProps) {
	return (
		<div className="flex flex-col gap-2">
			<RoleSelector
				{...selectionProps(field)}
				inputId="mention-cooldown-roles"
				max={MAX_MENTION_COOLDOWN_ROLES}
				roles={roles}
			>
				<Label sub={`Max. ${MAX_MENTION_COOLDOWN_ROLES}`}>Roles</Label>
			</RoleSelector>

			<FieldError field={field} />
		</div>
	);
}

interface MentionCooldownRolesProps {
	readonly field: AnyFieldApi;
	readonly roles: Role[];
}
