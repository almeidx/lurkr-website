import { Checkbox as HeroCheckbox } from "@heroui/react";
import type { PropsWithChildren } from "react";
import type { SettingField } from "@/lib/setting-field.ts";

export function Checkbox({ children, defaultValue, id }: CheckboxProps) {
	return (
		// `key` is required here to prevent rollback to previous setting after saving
		<HeroCheckbox defaultSelected={defaultValue} id={id} key={String(defaultValue)} name={id} variant="secondary">
			<HeroCheckbox.Content>
				<HeroCheckbox.Control>
					<HeroCheckbox.Indicator />
				</HeroCheckbox.Control>

				{children}
			</HeroCheckbox.Content>
		</HeroCheckbox>
	);
}

interface CheckboxProps extends PropsWithChildren {
	readonly defaultValue: boolean;
	readonly id: SettingField;
}
