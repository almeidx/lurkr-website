import type { AnyFieldApi } from "@tanstack/react-form";
import { fieldAria, FieldError } from "@/components/dashboard/FieldError.tsx";
import { Text } from "@/components/dashboard/Text.tsx";
import { Toggle } from "@/components/Toggle.tsx";

export function SyncRoleRewardsOnJoin({ field }: { readonly field: AnyFieldApi }) {
	return (
		<div className="flex flex-col gap-2">
			<div className="flex items-center gap-4">
				<Text
					docsPath="/guides/leveling-role-rewards#syncing-role-rewards-on-join"
					htmlFor="syncRoleRewardsOnJoin"
					tooltip="Choose if members should automatically receive their earned role rewards when they rejoin the server."
				>
					Automatically reassign role rewards to members when they rejoin the server?
				</Text>
				<Toggle
					{...fieldAria(field)}
					checked={field.state.value}
					id="syncRoleRewardsOnJoin"
					onBlur={field.handleBlur}
					onChange={field.handleChange}
				/>
			</div>

			<FieldError field={field} />
		</div>
	);
}
