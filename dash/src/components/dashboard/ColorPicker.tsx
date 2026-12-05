import { Label, Popover, Pressable } from "@heroui/react";
import { colorPickerVariants, colorSwatchVariants } from "@heroui/styles";
import { type CSSProperties, lazy, startTransition, useState } from "react";
import type { EmbedBuilderField, SettingField } from "@/lib/setting-field.ts";

// HeroUI's colour components are only downloaded once a popover opens: they are left out of the trigger, which draws
// what `ColorPicker.Trigger` and `ColorSwatch` would from the hex.
const ColorPickerPopover = lazy(async () => import("./ColorPickerPopover.tsx"));

const slots = colorPickerVariants();

export function ColorPicker({ "aria-label": ariaLabel, id, name, onChange, value }: ColorPickerProps) {
	const [hasOpened, setHasOpened] = useState(false);

	return (
		<>
			{name ? <input name={name} type="hidden" value={value} /> : null}

			<Popover
				onOpenChange={(isOpen) => {
					// In a transition, the popover shows once its code is there. A `Suspense` fallback would hold it back for
					// React's 300ms minimum instead.
					if (isOpen) startTransition(() => setHasOpened(true));
				}}
			>
				<div className={slots.base()} data-slot="color-picker">
					<Pressable>
						<button
							aria-label={`${ariaLabel}: ${value}`}
							className={slots.trigger()}
							data-slot="color-picker-trigger"
							id={id}
							type="button"
						>
							<span
								className={colorSwatchVariants({ shape: "square", size: "lg" })}
								data-slot="color-swatch"
								style={{ "--color-swatch-current": value } as CSSProperties}
							/>
							<Label className="font-mono text-sm">{value}</Label>
						</button>
					</Pressable>

					{hasOpened ? <ColorPickerPopover onChange={onChange} value={value} /> : null}
				</div>
			</Popover>
		</>
	);
}

interface ColorPickerProps {
	readonly "aria-label": string;
	readonly id?: string;
	readonly name?: EmbedBuilderField | SettingField;
	onChange(value: string): void;
	readonly value: string;
}
