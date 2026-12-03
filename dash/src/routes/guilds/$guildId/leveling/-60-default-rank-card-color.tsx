import { Button, ColorSwatch, Popover } from "@heroui/react";
import { inputVariants } from "@heroui/styles";
import { useState } from "react";
import { HexColorInput } from "react-colorful";
import { ColorPicker } from "@/components/dashboard/ColorPicker.tsx";
import { Colorize } from "@/components/icons/mdi/colorize.tsx";
import { DEFAULT_ACCENT_COLOR } from "@/utils/constants.ts";

export function DefaultRankCardColor({ defaultAccentColour }: DefaultRankCardColorProps) {
	const [color, setColor] = useState(defaultAccentColour ?? DEFAULT_ACCENT_COLOR);

	return (
		<div className="flex items-center gap-2">
			<Popover>
				<Button aria-label="Pick a color" isIconOnly variant="secondary">
					<Colorize />
				</Button>

				<Popover.Content offset={16}>
					<Popover.Dialog aria-label="Color picker">
						<ColorPicker onChange={setColor} value={color} />
					</Popover.Dialog>
				</Popover.Content>
			</Popover>

			<HexColorInput
				className={inputVariants({ className: "w-52 md:w-64", variant: "secondary" })}
				color={color}
				aria-label="Rank card colour"
				id="accentColour"
				name="accentColour"
				onChange={setColor}
				prefixed
			/>

			<ColorSwatch color={color} shape="square" />
		</div>
	);
}

interface DefaultRankCardColorProps {
	readonly defaultAccentColour: string | null;
}
