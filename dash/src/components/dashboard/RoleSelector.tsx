import type { PropsWithChildren } from "react";
import { MultiSelect } from "@/components/dashboard/MultiSelect.tsx";
import type { Role } from "@/lib/guild.ts";
import type { SettingField } from "@/lib/setting-field.ts";
import { decimalRoleColorToHex } from "@/utils/decimal-to-hex-color.ts";

function roleDot({ resolvedColor }: RoleWithResolvedColor) {
	return <span className="size-[0.8em] shrink-0 rounded-full" style={{ backgroundColor: resolvedColor }} />;
}

export function RoleSelector({
	"aria-label": ariaLabel,
	children,
	defaultValues,
	inputId,
	max,
	onChange,
	roles,
	settingId,
}: RoleSelectorProps) {
	const roleOptions = roles.map((role) => ({
		...role,
		resolvedColor: decimalRoleColorToHex(role.color),
	}));

	return (
		<MultiSelect
			aria-label={ariaLabel}
			defaultValues={defaultValues}
			icon={roleDot}
			inputId={inputId}
			max={max}
			noun="roles"
			onChange={onChange}
			placeholder="e.g. Member"
			sections={[{ items: roleOptions, name: null }]}
			settingId={settingId}
		>
			{children}
		</MultiSelect>
	);
}

interface RoleSelectorProps extends PropsWithChildren {
	readonly defaultValues: RoleWithResolvedColor[];
	/** Names the picker, for when the children have no label for it. */
	readonly "aria-label"?: string;
	/** Id of the button that opens the list */
	readonly inputId: string;
	readonly max: number;
	onChange?(newValues: readonly RoleWithResolvedColor[]): void;
	readonly roles: Role[];
	/** Form field to submit the selected ids in, comma-separated. Without it, they aren't submitted. */
	readonly settingId?: SettingField;
}

type RoleWithResolvedColor = Role & { readonly resolvedColor: string };
