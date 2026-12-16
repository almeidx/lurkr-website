import type { AnyFieldApi } from "@tanstack/react-form";
import { fieldAria, FieldError } from "@/components/form/field-error.tsx";
import { Label } from "@/components/form/label.tsx";
import type { Role } from "@/modules/dashboard/api-types.ts";
import { MAX_MENTION_COOLDOWN_ROLES } from "@/modules/dashboard/limits.ts";
import { RoleSelector } from "@/modules/dashboard/role-selector.tsx";

export function MentionCooldownRoles({ field, roles }: MentionCooldownRolesProps) {
	return (
		<div className="flex flex-col gap-2">
			<RoleSelector
				{...fieldAria(field)}
				inputId="mention-cooldown-roles"
				max={MAX_MENTION_COOLDOWN_ROLES}
				onBlur={field.handleBlur}
				onChange={field.handleChange}
				roles={roles}
				value={field.state.value}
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
