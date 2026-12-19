import { Slider as HeroSlider } from "@heroui/react";
import { inputVariants } from "@heroui/styles";
import clsx from "clsx";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { labelId } from "@/components/form/label.tsx";

/**
 * A number from `min` to `max` in steps of `step`, picked on a slider or typed in the box beside it. The label is the
 * caller's, with the id `labelId(id)` (`Text` with `htmlFor={id}`).
 */
export function Slider({
	"aria-describedby": ariaDescribedBy,
	"aria-invalid": ariaInvalid,
	id,
	max,
	min,
	mobileStepsToHide,
	onBlur,
	onChange,
	step,
	steps,
	text,
	value,
}: SliderProps) {
	const thumbInputRef = useRef<HTMLInputElement>(null);
	// What is typed in the box, until it is left: a box that showed `value` instead couldn't be cleared to type another
	const [draft, setDraft] = useState<string | null>(null);
	const labelledBy = labelId(id);

	// The label is rendered by the caller, and React Aria picks the id of the thumb's input, so the label's `htmlFor`
	// cannot point at it: a click on the label is forwarded instead.
	useEffect(() => {
		const label = document.querySelector(`#${labelledBy}`);
		if (!label) return;

		function focusThumb() {
			thumbInputRef.current?.focus();
		}

		label.addEventListener("click", focusThumb);
		return () => label.removeEventListener("click", focusThumb);
	}, [labelledBy]);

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

	function commit(raw: number) {
		if (Number.isNaN(raw)) return;
		onChange(snapToStep(Math.min(Math.max(raw, min), max), min, max, step));
	}

	function commitDraft() {
		if (draft !== null && draft.trim() !== "") {
			commit((text ? text.parse(draft) : Number(draft)) ?? Number.NaN);
		}

		setDraft(null);
	}

	function handleSliderChange(next: number | number[]) {
		if (typeof next === "number") commit(next);
	}

	function handleNumberChange(raw: string) {
		setDraft(raw);
		// The slider follows what is typed; a box left empty goes back to the value when it is left
		if (raw !== "") commit(Number(raw));
	}

	function handleBlur() {
		commitDraft();
		onBlur?.();
	}

	function handleTextKeyDown(event: KeyboardEvent<HTMLInputElement>) {
		if (event.key === "Enter") commitDraft();
	}

	const box = {
		"aria-describedby": ariaDescribedBy,
		"aria-invalid": ariaInvalid,
		"aria-label": "Value",
		onBlur: handleBlur,
		value: draft ?? (text ? text.format(value) : String(value)),
	};

	return (
		// The margin is where the scale under the track is drawn
		<div className={clsx("flex max-w-lg items-start gap-4", steps.length > 0 && "mb-3")}>
			<HeroSlider
				aria-labelledby={labelledBy}
				// The box beside it is taller than the track: their middles share a line, and the scale hangs below
				className="mt-1.25 flex-1"
				id={id}
				maxValue={max}
				minValue={min}
				onChange={handleSliderChange}
				step={step}
				value={Math.min(Math.max(value, min), max)}
			>
				<HeroSlider.Track>
					<HeroSlider.Fill />
					<HeroSlider.Thumb aria-labelledby={labelledBy} inputRef={thumbInputRef} onBlur={onBlur} />
				</HeroSlider.Track>

				{/* React Aria names the thumb after everything in the slider, so the scale is kept out of it */}
				<HeroSlider.Marks aria-hidden>{marks}</HeroSlider.Marks>
			</HeroSlider>

			{text ? (
				<input
					{...box}
					className={inputVariants({
						className: "w-24 px-2 text-center font-medium tabular-nums",
						variant: "secondary",
					})}
					onChange={(event) => setDraft(event.target.value)}
					onKeyDown={handleTextKeyDown}
					type="text"
				/>
			) : (
				<input
					{...box}
					className={inputVariants({
						className: "w-20 px-2 text-center font-medium tabular-nums",
						variant: "secondary",
					})}
					max={max}
					min={min}
					onChange={(event) => handleNumberChange(event.target.value)}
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
	readonly "aria-describedby"?: string | undefined;
	readonly "aria-invalid"?: boolean | undefined;
	/** Also the slider's id, to which the caller's label (`labelId(id)`) forwards clicks. */
	readonly id: string;
	readonly max: number;
	readonly min: number;
	readonly mobileStepsToHide?: number[];
	onBlur?(): void;
	/** Called with the new value, kept within `min` and `max` and on a step. */
	onChange(value: number): void;
	readonly step: number;
	readonly steps: number[] | string[];
	/** Shows the value in the box as text, read back with `parse` (`null` when it isn't a value). */
	readonly text?: {
		readonly format: (value: number) => string;
		readonly parse: (text: string) => number | null;
	};
	readonly value: number;
}
