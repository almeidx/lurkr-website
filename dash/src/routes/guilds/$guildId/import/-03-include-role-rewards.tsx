import { Text } from "@/components/dashboard/Text.tsx";
import { Toggle } from "@/components/Toggle.tsx";

export function IncludeRoleRewards() {
	return (
		<div className="flex items-center gap-4">
			<Text htmlFor="withRoleRewards">Include role rewards:</Text>

			<Toggle id="withRoleRewards" initialValue={false} />
		</div>
	);
}
