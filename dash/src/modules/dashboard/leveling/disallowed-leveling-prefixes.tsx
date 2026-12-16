import type { AnyFieldApi } from "@tanstack/react-form";
import { CreatableList } from "@/components/form/creatable-list.tsx";
import { Label } from "@/components/form/label.tsx";
import { limitFor, limitLabel } from "@/modules/dashboard/limits.ts";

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
