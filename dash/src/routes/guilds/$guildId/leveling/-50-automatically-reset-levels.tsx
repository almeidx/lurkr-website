import { Checkbox } from "@/components/dashboard/Checkbox.tsx";
import { AutoResetLevels } from "@/lib/guild.ts";

export function AutomaticallyResetLevels({ defaultValue }: { readonly defaultValue: AutoResetLevels }) {
	return (
		<div className="flex flex-col gap-3">
			<Checkbox
				defaultValue={defaultValue === AutoResetLevels.Leave || defaultValue === AutoResetLevels.BanAndLeave}
				id="autoResetLevelsLeave"
			>
				When the user leaves
			</Checkbox>

			<Checkbox
				defaultValue={defaultValue === AutoResetLevels.Ban || defaultValue === AutoResetLevels.BanAndLeave}
				id="autoResetLevelsBan"
			>
				When the user is banned
			</Checkbox>
		</div>
	);
}
