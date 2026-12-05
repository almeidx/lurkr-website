import { ToggleButton, ToggleButtonGroup } from "@heroui/react";
import Display from "~icons/gravity-ui/display";
import Moon from "~icons/gravity-ui/moon";
import Sun from "~icons/gravity-ui/sun";
import { type ColorSchemePreference, useColorScheme } from "@/lib/color-scheme.ts";

export function ColorSchemeSwitch() {
	const { preference, setPreference } = useColorScheme();

	// A radio group: only the selected option is a tab stop. The group moves focus with the arrows, so the option they
	// land on is selected too, or a Tab back into the group would return to an option that is not.
	function optionProps(option: ColorSchemePreference) {
		return {
			excludeFromTabOrder: option !== preference,
			id: option,
			onKeyUp(event: { key: string }) {
				if (event.key === "ArrowLeft" || event.key === "ArrowRight") setPreference(option);
			},
		};
	}

	return (
		<ToggleButtonGroup
			aria-label="Theme"
			disallowEmptySelection
			onSelectionChange={(keys) => {
				const [selected] = keys;
				if (selected) setPreference(selected as ColorSchemePreference);
			}}
			selectedKeys={[preference]}
			selectionMode="single"
			size="sm"
		>
			<ToggleButton aria-label="System" isIconOnly {...optionProps("system")}>
				<Display />
			</ToggleButton>
			<ToggleButton aria-label="Light" isIconOnly {...optionProps("light")}>
				<ToggleButtonGroup.Separator />
				<Sun />
			</ToggleButton>
			<ToggleButton aria-label="Dark" isIconOnly {...optionProps("dark")}>
				<ToggleButtonGroup.Separator />
				<Moon />
			</ToggleButton>
		</ToggleButtonGroup>
	);
}
