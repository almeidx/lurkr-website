import type { AnyFieldApi } from "@tanstack/react-form";
import { fieldAria, FieldError } from "@/components/dashboard/FieldError.tsx";
import { Label } from "@/components/dashboard/Label.tsx";
import { RoleSelector } from "@/components/dashboard/RoleSelector.tsx";
import { MAX_MENTION_COOLDOWN_ROLES } from "@/lib/guild-config.ts";
import type { Role } from "@/lib/guild.ts";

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
