import {
	type Color,
	ColorArea,
	ColorField,
	ColorSlider,
	ColorSwatch,
	ColorPicker as HeroColorPicker,
	Label,
	parseColor,
} from "@heroui/react";
import { useState } from "react";

export function ColorPicker({ "aria-label": ariaLabel, id, name, onChange, value }: ColorPickerProps) {
	// A hex has no hue for black or a grey: the picker keeps its own `Color`, replaced only when `value` stops matching it
	const [color, setColor] = useState(() => parseColor(value));

	if (color.toString("hex").toLowerCase() !== value.toLowerCase()) {
		setColor(parseColor(value));
	}

	function handleChange(next: Color) {
		// The hex field reads four digits as #rgba, and these colours have no alpha
		const opaque = next.withChannelValue("alpha", 1);
		setColor(opaque);
		onChange(opaque.toString("hex").toLowerCase());
	}

	return (
		<>
			{name ? <input name={name} type="hidden" value={value} /> : null}

			<HeroColorPicker onChange={handleChange} value={color}>
				<HeroColorPicker.Trigger aria-label={`${ariaLabel}: ${value}`} id={id}>
					<ColorSwatch shape="square" size="lg" />
					<Label className="font-mono text-sm">{value}</Label>
				</HeroColorPicker.Trigger>

				<HeroColorPicker.Popover className="gap-2">
					<ColorArea
						aria-label="Color area"
						className="max-w-full"
						colorSpace="hsb"
						xChannel="saturation"
						yChannel="brightness"
					>
						<ColorArea.Thumb />
					</ColorArea>

					<ColorSlider aria-label="Hue slider" channel="hue" className="gap-1 px-1" colorSpace="hsb">
						<Label>Hue</Label>
						<ColorSlider.Output className="text-muted" />
						<ColorSlider.Track>
							<ColorSlider.Thumb />
						</ColorSlider.Track>
					</ColorSlider>

					<ColorField aria-label="Hex color">
						<ColorField.Group variant="secondary">
							<ColorField.Prefix>
								<ColorSwatch size="xs" />
							</ColorField.Prefix>
							<ColorField.Input />
						</ColorField.Group>
					</ColorField>
				</HeroColorPicker.Popover>
			</HeroColorPicker>
		</>
	);
}

interface ColorPickerProps {
	readonly "aria-label": string;
	readonly id?: string;
	readonly name?: string;
	onChange(value: string): void;
	readonly value: string;
}
