import { Slider as HeroSlider } from "@heroui/react";
import { inputVariants } from "@heroui/styles";
import { type ChangeEvent, type FocusEvent, type KeyboardEvent, useEffect, useRef, useState } from "react";
import type { SettingField } from "@/lib/setting-field.ts";

export function Slider({ defaultValue, id, max, min, mobileStepsToHide, onChange, step, steps, text }: SliderProps) {
	const thumbInputRef = useRef<HTMLInputElement>(null);
	const secondaryRef = useRef<HTMLInputElement>(null);
	const isResetting = useRef(false);

	const initialValue = Math.min(Math.max(defaultValue, min), max);
	const initialText = text ? text.format(initialValue) : String(initialValue);
	// Like the value of an uncontrolled input: the default until it is edited, and again once the form is reset
	const [editedValue, setEditedValue] = useState<number | null>(null);
	const value = editedValue ?? initialValue;
	const labelId = `${id}-label`;

	// React Aria resets the thumb to the value it was mounted with and reports that as a change. A reset goes back
	// to the current default instead, without calling `onChange`, as it does for a native input.
	useEffect(() => {
		const form = thumbInputRef.current?.form;
		if (!form) return;

		function handleReset() {
			isResetting.current = true;
			setEditedValue(null);
			queueMicrotask(() => {
				isResetting.current = false;
			});
		}

		form.addEventListener("reset", handleReset, { capture: true });
		return () => form.removeEventListener("reset", handleReset, { capture: true });
	}, []);

	// The label is rendered by the caller, and React Aria picks the id of the thumb's input, so the label's `htmlFor`
	// cannot point at it: a click on the label is forwarded instead.
	useEffect(() => {
		const label = document.querySelector(`#${labelId}`);
		if (!label) return;

		function focusThumb() {
			thumbInputRef.current?.focus();
		}

		label.addEventListener("click", focusThumb);
		return () => label.removeEventListener("click", focusThumb);
	}, [labelId]);

	const marks = steps.map((label, index) => (
		<HeroSlider.Mark
			// The back and forward with the hidden class is due to the aside menu appearing on the md: breakpoint
			className={mobileStepsToHide?.includes(index) ? "hidden xs:block md:hidden lg:block" : undefined}
			key={`${id}-${label}`}
			value={Math.min(min + ((max - min) * index) / (steps.length - 1), max)}
		>
			{label}
		</HeroSlider.Mark>
	));

	function commit(raw: number, options?: { skipDisplay?: boolean }) {
		if (Number.isNaN(raw)) return;
		const clamped = Math.min(Math.max(raw, min), max);
		setEditedValue(snapToStep(clamped, min, max, step));
		if (!options?.skipDisplay && secondaryRef.current) {
			secondaryRef.current.value = text ? text.format(clamped) : String(clamped);
		}
		onChange?.(clamped);
	}

	function handleSliderChange(next: number | number[]) {
		if (isResetting.current || typeof next !== "number") return;
		commit(next);
	}

	function handleNumberChange(event: ChangeEvent<HTMLInputElement>) {
		const raw = event.target.value;
		if (raw === "") return;
		commit(Number(raw), { skipDisplay: true });
	}

	function handleNumberBlur(event: FocusEvent<HTMLInputElement>) {
		const raw = event.target.value;
		const val = raw === "" ? Number.NaN : Number(raw);
		commit(Number.isNaN(val) ? value : val);
	}

	function commitTextInput(raw: string) {
		if (!text) return;
		const parsed = text.parse(raw);
		commit(parsed == null || Number.isNaN(parsed) ? value : parsed);
	}

	function handleTextBlur(event: FocusEvent<HTMLInputElement>) {
		commitTextInput(event.target.value);
	}

	function handleTextKeyDown(event: KeyboardEvent<HTMLInputElement>) {
		if (event.key === "Enter") commitTextInput(event.currentTarget.value);
	}

	return (
		<div className="mb-3 flex max-w-lg items-center gap-4">
			<HeroSlider
				aria-labelledby={labelId}
				className="flex-1"
				id={id}
				maxValue={max}
				minValue={min}
				onChange={handleSliderChange}
				step={step}
				value={value}
			>
				<HeroSlider.Track>
					<HeroSlider.Fill />
					<HeroSlider.Thumb aria-labelledby={labelId} inputRef={thumbInputRef} name={id} />
				</HeroSlider.Track>

				{/* React Aria names the thumb after everything in the slider, so the scale is kept out of it */}
				<HeroSlider.Marks aria-hidden>{marks}</HeroSlider.Marks>
			</HeroSlider>

			{text ? (
				<input
					aria-label="Value"
					className={inputVariants({
						className: "w-24 px-2 text-center font-medium tabular-nums",
						variant: "secondary",
					})}
					defaultValue={initialText}
					onBlur={handleTextBlur}
					onKeyDown={handleTextKeyDown}
					ref={secondaryRef}
					type="text"
				/>
			) : (
				<input
					aria-label="Value"
					className={inputVariants({
						className: "w-20 px-2 text-center font-medium tabular-nums",
						variant: "secondary",
					})}
					defaultValue={initialValue}
					max={max}
					min={min}
					onBlur={handleNumberBlur}
					onChange={handleNumberChange}
					ref={secondaryRef}
					step={step}
					type="number"
				/>
			)}
		</div>
	);
}

/** The value a native range input holds for `value`: the nearest step counted from `min`, a half rounding up. */
function snapToStep(value: number, min: number, max: number, step: number) {
	// `toFixed` drops the binary noise of the division, which would turn a half into just under one
	const stepCount = Math.round(Number(((value - min) / step).toFixed(6)));
	const decimals = Math.max(...[min, step].map((bound) => bound.toString().split(".")[1]?.length ?? 0));

	return Math.min(Number((min + stepCount * step).toFixed(decimals)), max);
}

interface SliderProps {
	readonly defaultValue: number;
	readonly id: SettingField;
	readonly max: number;
	readonly min: number;
	readonly step: number;
	readonly steps: number[] | string[];
	readonly mobileStepsToHide?: number[];
	onChange?(value: number): void;
	readonly text?: {
		readonly format: (value: number) => string;
		readonly parse: (text: string) => number | null;
	};
}
