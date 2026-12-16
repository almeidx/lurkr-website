import type { AnyFieldApi } from "@tanstack/react-form";
import { fieldAria, FieldError } from "@/components/form/field-error.tsx";
import { Label } from "@/components/form/label.tsx";
import type { Role } from "@/modules/dashboard/api-types.ts";
import { RoleSelector } from "@/modules/dashboard/role-selector.tsx";

export function TopLevelingRole({ field, roles }: AllTimeLeaderboardChampionProps) {
	return (
		<div className="flex flex-col gap-2">
			<RoleSelector
				{...fieldAria(field)}
				inputId="all-time-leaderboard-champion"
				max={1}
				onBlur={field.handleBlur}
				onChange={(ids) => field.handleChange(ids[0] ?? null)}
				roles={roles}
				value={field.state.value === null ? [] : [field.state.value]}
			>
				<Label sub="Max. 1">Role</Label>
			</RoleSelector>

			<FieldError field={field} />
		</div>
	);
}

interface AllTimeLeaderboardChampionProps {
	readonly field: AnyFieldApi;
	readonly roles: Role[];
}
