import { Chip } from "@heroui/react";
import type { Role } from "@/modules/dashboard/api-types.ts";
import { decimalRoleColorToHex } from "@/utils/decimal-to-hex-color.ts";

export function RoleRewardDisplay({ level, roles }: RoleReward) {
	return (
		<div className="contents">
			<Chip className="w-full min-w-9 justify-center" color="accent" size="lg" variant="soft">
				{level}
			</Chip>

			<div className="flex flex-wrap gap-2 overflow-x-hidden">
				{roles.map((role) => (
					<RoleDisplay key={role.id} {...role} />
				))}
			</div>
		</div>
	);
}

export function RoleDisplay({ name, color }: Role) {
	const hex = decimalRoleColorToHex(color);

	return (
		<Chip className="max-w-full shrink">
			<span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: hex }} />
			<Chip.Label className="truncate">{name}</Chip.Label>
		</Chip>
	);
}

export interface RoleReward {
	readonly id: string;
	readonly level: number;
	readonly roles: Role[];
}
