import type { AnyFieldApi } from "@tanstack/react-form";
import type { ReactNode } from "react";
import { DocsBubble } from "@/components/docs-bubble.tsx";
import { fieldAria, FieldError } from "@/components/form/field-error.tsx";
import { Label } from "@/components/form/label.tsx";
import type { Role } from "@/modules/dashboard/api-types.ts";
import { limitFor, limitLabel } from "@/modules/dashboard/limits.ts";
import { RoleSelector } from "@/modules/dashboard/role-selector.tsx";

/** The roles of `field` (`Snowflake[]`), up to the guild's limit, with their label and errors. */
export function LimitedRoleSelector(props: LimitedRoleSelectorProps) {
	const { field, inputId, label, limit, premium, roles, unit } = props;

	const labelElement = <Label sub={limitLabel(limit, unit)}>{label}</Label>;

	return (
		<div className="flex flex-col gap-2">
			<RoleSelector
				{...fieldAria(field)}
				inputId={inputId}
				max={limitFor(limit, premium)}
				onBlur={field.handleBlur}
				onChange={field.handleChange}
				roles={roles}
				value={field.state.value}
			>
				{"docsPath" in props ? (
					<div className="flex items-center">
						{labelElement}

						<DocsBubble path={props.docsPath} tooltip={props.tooltip} />
					</div>
				) : (
					labelElement
				)}
			</RoleSelector>

			<FieldError field={field} />
		</div>
	);
}

type LimitedRoleSelectorProps =
	| BaseLimitedRoleSelectorProps
	| (BaseLimitedRoleSelectorProps & {
			readonly docsPath: string;
			readonly tooltip: string;
	  });

interface BaseLimitedRoleSelectorProps {
	readonly field: AnyFieldApi;
	readonly inputId: string;
	readonly label: ReactNode;
	readonly limit: "autoRole" | "milestonesRoles" | "noRoleRewardRoles" | "noTopXpRoles" | "noXpRoles";
	readonly premium: boolean;
	readonly roles: Role[];
	readonly unit?: string;
}
