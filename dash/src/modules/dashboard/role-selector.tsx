import { MultiSelect, type SelectorProps } from "@/components/form/multi-select.tsx";
import type { InactiveItem } from "@/modules/dashboard/inactive-list.tsx";
import { decimalRoleColorToHex } from "@/utils/decimal-to-hex-color.ts";
import type { Role } from "@/utils/discord.ts";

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

/**
 * How an inactive role id is shown: as the role of `roles`, or under a neutral name once the role no longer exists, so
 * that it can still be removed.
 */
export function roleItem(roles: readonly Role[]) {
	return (id: string): InactiveItem => {
		const role = roles.find((candidate) => candidate.id === id);

		return role
			? { icon: roleDot({ ...role, resolvedColor: decimalRoleColorToHex(role.color) }), name: role.name }
			: { name: "Unknown role" };
	};
}

interface RoleSelectorProps extends SelectorProps {
	readonly roles: Role[];
}

type RoleWithResolvedColor = Role & { readonly resolvedColor: string };
