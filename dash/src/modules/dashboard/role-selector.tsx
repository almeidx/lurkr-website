import { MultiSelect, type SelectorProps } from "@/components/form/multi-select.tsx";
import type { Role } from "@/modules/dashboard/api-types.ts";
import { decimalRoleColorToHex } from "@/utils/decimal-to-hex-color.ts";

function roleDot({ resolvedColor }: RoleWithResolvedColor) {
	return <span className="size-[0.8em] shrink-0 rounded-full" style={{ backgroundColor: resolvedColor }} />;
}

/** Picks up to `max` of `roles`. */
export function RoleSelector({ roles, ...props }: RoleSelectorProps) {
	const roleOptions = roles.map((role) => ({
		...role,
		resolvedColor: decimalRoleColorToHex(role.color),
	}));

	return (
		<MultiSelect
			{...props}
			icon={roleDot}
			noun="roles"
			placeholder="e.g. Member"
			sections={[{ items: roleOptions, name: null }]}
		/>
	);
}

interface RoleSelectorProps extends SelectorProps {
	readonly roles: Role[];
}

type RoleWithResolvedColor = Role & { readonly resolvedColor: string };
