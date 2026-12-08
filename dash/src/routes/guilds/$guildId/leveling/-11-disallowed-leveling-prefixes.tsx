import type { AnyFieldApi } from "@tanstack/react-form";
import { CreatableList } from "@/components/dashboard/CreatableList.tsx";
import { Label } from "@/components/dashboard/Label.tsx";
import { limitFor, limitLabel } from "@/lib/guild-config.ts";

export function DisallowedLevelingPrefixes({ field, premium }: DisallowedLevelingPrefixesProps) {
	return (
		<CreatableList
			field={field}
			inputId="disallowed-leveling-prefixes"
			max={limitFor("xpDisallowedPrefixes", premium)}
			placeholder="Type something and press enter, e.g. !"
		>
			<Label sub={limitLabel("xpDisallowedPrefixes")}>Prefixes</Label>
		</CreatableList>
	);
}

interface DisallowedLevelingPrefixesProps {
	readonly field: AnyFieldApi;
	readonly premium: boolean;
}
