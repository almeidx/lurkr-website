import { Chip } from "@heroui/react";
import { ApiKeyPermission } from "@/modules/profile/api-types.ts";

/** What an API key's permission is called. */
export const API_KEY_PERMISSION_LABELS = {
	[ApiKeyPermission.Read]: "Read",
	[ApiKeyPermission.Write]: "Read/Write",
} as const satisfies Record<ApiKeyPermission, string>;

export function ApiKeyPermissionChip({ permission }: { readonly permission: ApiKeyPermission }) {
	return (
		<Chip color={permission === ApiKeyPermission.Read ? "success" : "warning"} size="sm" variant="soft">
			{API_KEY_PERMISSION_LABELS[permission]}
		</Chip>
	);
}
