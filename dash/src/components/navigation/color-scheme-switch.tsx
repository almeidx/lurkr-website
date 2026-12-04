import { ToggleButton, ToggleButtonGroup } from "@heroui/react";
import Display from "~icons/gravity-ui/display";
import Moon from "~icons/gravity-ui/moon";
import Sun from "~icons/gravity-ui/sun";
import { type ColorSchemePreference, useColorScheme } from "@/lib/color-scheme.ts";

export function ColorSchemeSwitch() {
	const { preference, setPreference } = useColorScheme();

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
			<ToggleButton aria-label="System" id="system" isIconOnly>
				<Display />
			</ToggleButton>
			<ToggleButton aria-label="Light" id="light" isIconOnly>
				<ToggleButtonGroup.Separator />
				<Sun />
			</ToggleButton>
			<ToggleButton aria-label="Dark" id="dark" isIconOnly>
				<ToggleButtonGroup.Separator />
				<Moon />
			</ToggleButton>
		</ToggleButtonGroup>
	);
}
