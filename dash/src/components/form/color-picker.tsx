import { Label, Popover, Pressable } from "@heroui/react";
import { colorPickerVariants, colorSwatchVariants } from "@heroui/styles";
import { type CSSProperties, lazy, startTransition, useState } from "react";

// HeroUI's colour components are only downloaded once a popover opens: they are left out of the trigger, which draws
// what `ColorPicker.Trigger` and `ColorSwatch` would from the hex.
const ColorPickerPopover = lazy(async () =>
	import("@/components/form/color-picker-popover.tsx").then((mod) => ({ default: mod.ColorPickerPopover })),
);

const slots = colorPickerVariants();

export function ColorPicker({
	"aria-describedby": ariaDescribedBy,
	"aria-invalid": ariaInvalid,
	"aria-label": ariaLabel,
	id,
	onBlur,
	onChange,
	value,
}: ColorPickerProps) {
	const [hasOpened, setHasOpened] = useState(false);

	return (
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
						aria-describedby={ariaDescribedBy}
						aria-label={`${ariaLabel}: ${value}`}
						className={slots.trigger()}
						// A button can't be `aria-invalid`: the error it is described by says it
						data-invalid={ariaInvalid || undefined}
						data-slot="color-picker-trigger"
						id={id}
						onBlur={onBlur}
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
	);
}

interface ColorPickerProps {
	readonly "aria-describedby"?: string | undefined;
	readonly "aria-invalid"?: boolean | undefined;
	readonly "aria-label": string;
	readonly id?: string;
	onBlur?(): void;
	/** Called with the new colour as a lowercase `#rrggbb` hex. */
	onChange(value: string): void;
	/** A `#rrggbb` hex. */
	readonly value: string;
}
