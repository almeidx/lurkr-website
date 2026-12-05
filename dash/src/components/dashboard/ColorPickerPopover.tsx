import {
	type Color,
	ColorArea,
	ColorField,
	ColorPicker,
	ColorSlider,
	ColorSwatch,
	Label,
	parseColor,
} from "@heroui/react";
import { colorPickerVariants } from "@heroui/styles";
import { useState } from "react";

export default function ColorPickerPopover({ onChange, value }: ColorPickerPopoverProps) {
	// A hex has no hue for black or a grey: the picker keeps its own `Color`, replaced only when `value` stops matching it
	const [color, setColor] = useState(() => parseColor(value));

	if (color.toString("hex").toLowerCase() !== value.toLowerCase()) {
		setColor(parseColor(value));
	}

	function handleChange(next: Color | null) {
		// The hex field reports a cleared value as null, which the picker ignores
		if (!next) return;

		// The hex field reads four digits as #rgba, and these colours have no alpha
		const opaque = next.withChannelValue("alpha", 1);
		setColor(opaque);
		onChange(opaque.toString("hex").toLowerCase());
	}

	return (
		<ColorPicker.Popover className={colorPickerVariants().popover({ className: "gap-2" })}>
			<ColorArea
				aria-label="Color area"
				className="max-w-full"
				colorSpace="hsb"
				onChange={handleChange}
				value={color}
				xChannel="saturation"
				yChannel="brightness"
			>
				<ColorArea.Thumb />
			</ColorArea>

			<ColorSlider
				aria-label="Hue slider"
				channel="hue"
				className="gap-1 px-1"
				colorSpace="hsb"
				onChange={handleChange}
				value={color}
			>
				<Label>Hue</Label>
				<ColorSlider.Output className="text-muted" />
				<ColorSlider.Track>
					<ColorSlider.Thumb />
				</ColorSlider.Track>
			</ColorSlider>

			<ColorField aria-label="Hex color" onChange={handleChange} value={color}>
				<ColorField.Group variant="secondary">
					<ColorField.Prefix>
						<ColorSwatch color={color} size="xs" />
					</ColorField.Prefix>
					<ColorField.Input />
				</ColorField.Group>
			</ColorField>
		</ColorPicker.Popover>
	);
}

interface ColorPickerPopoverProps {
	onChange(value: string): void;
	readonly value: string;
}
