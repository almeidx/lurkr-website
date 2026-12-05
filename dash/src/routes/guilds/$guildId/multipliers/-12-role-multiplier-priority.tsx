import { Radio, RadioGroup } from "@/components/dashboard/Radio.tsx";
import type { SettingField } from "@/lib/setting-field.ts";

export function RoleMultiplierPriority({ defaultValue }: { readonly defaultValue: boolean }) {
	return (
		<RadioGroup
			aria-label="Role multiplier priority"
			className="w-fit"
			defaultValue={defaultValue.toString()}
			key={defaultValue.toString()}
			name={"prioritiseMultiplierRoleHierarchy" satisfies SettingField}
			variant="secondary"
		>
			<Radio value="false">Highest multiplier value</Radio>
			<Radio value="true">Highest role in the hierarchy</Radio>
		</RadioGroup>
	);
}
