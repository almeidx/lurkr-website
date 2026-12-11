import type { AnyFieldApi } from "@tanstack/react-form";
import { FieldError } from "@/components/dashboard/FieldError.tsx";
import { Text } from "@/components/dashboard/Text.tsx";
import { Toggle } from "@/components/Toggle.tsx";

export function StoreMemberCountData({ field }: { readonly field: AnyFieldApi }) {
	return (
		<div className="flex flex-col gap-2">
			<div className="flex items-center gap-4">
				<Text
					docsPath="/utility-commands/member-graph#description"
					htmlFor="storeCounts"
					tooltip="Toggles whether Lurkr will track how many members join and leave your server. This powers the Member Growth page and commands like /membergraph, /growthchange and /predict."
				>
					Enable member join/leave tracking for insight commands…
				</Text>

				<Toggle checked={field.state.value === true} id="storeCounts" onChange={field.handleChange} />
			</div>

			<FieldError field={field} />
		</div>
	);
}
