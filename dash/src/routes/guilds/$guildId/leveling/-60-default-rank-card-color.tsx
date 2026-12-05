import { useState } from "react";
import { ColorPicker } from "@/components/dashboard/ColorPicker.tsx";
import { DEFAULT_ACCENT_COLOR } from "@/utils/constants.ts";

export function DefaultRankCardColor({ defaultAccentColour }: DefaultRankCardColorProps) {
	const [color, setColor] = useState(defaultAccentColour ?? DEFAULT_ACCENT_COLOR);

	return (
		<ColorPicker
			aria-label="Rank card colour"
			id="accentColour"
			name="accentColour"
			onChange={setColor}
			value={color}
		/>
	);
}

interface DefaultRankCardColorProps {
	readonly defaultAccentColour: string | null;
}
