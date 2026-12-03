import { inputVariants } from "@heroui/styles";
import clsx from "clsx";
import { type ChangeEvent, type FocusEvent, type KeyboardEvent, useRef } from "react";

const GRADIENT_TRACK = ", linear-gradient(94deg, #ffe87c 0%, #ff7077 100%)";

export function Slider({ defaultValue, id, max, min, mobileStepsToHide, onChange, step, steps, text }: SliderProps) {
	const sliderRef = useRef<HTMLInputElement>(null);
	const secondaryRef = useRef<HTMLInputElement>(null);

	const initialValue = Math.min(Math.max(defaultValue, min), max);
	const initialBackground = computeBackground(initialValue, min, max);
	const initialText = text ? text.format(initialValue) : String(initialValue);

	const stepSpans = steps.map((step, idx) => (
		<span
			className={clsx(
				"h-2.5 w-px justify-center bg-muted leading-10",
				// The back and forward with the hidden class is due to the aside menu appearing on the md: breakpoint
				mobileStepsToHide?.includes(idx) ? "hidden xs:flex md:hidden lg:flex" : "flex",
			)}
			key={`${id}-${step}`}
		>
			{step}
		</span>
	));

	function commit(raw: number, options?: { skipDisplay?: boolean }) {
		if (Number.isNaN(raw)) return;
		const clamped = Math.min(Math.max(raw, min), max);
		if (sliderRef.current) {
			sliderRef.current.value = String(clamped);
			sliderRef.current.style.background = computeBackground(clamped, min, max);
		}
		if (!options?.skipDisplay && secondaryRef.current) {
			secondaryRef.current.value = text ? text.format(clamped) : String(clamped);
		}
		onChange?.(clamped);
	}

	function handleSliderChange(event: ChangeEvent<HTMLInputElement>) {
		commit(Number(event.target.value));
	}

	function handleNumberChange(event: ChangeEvent<HTMLInputElement>) {
		const raw = event.target.value;
		if (raw === "") return;
		commit(Number(raw), { skipDisplay: true });
	}

	function handleNumberBlur(event: FocusEvent<HTMLInputElement>) {
		const raw = event.target.value;
		const val = raw === "" ? Number.NaN : Number(raw);
		const current = sliderRef.current ? Number(sliderRef.current.value) : initialValue;
		commit(Number.isNaN(val) ? current : val);
	}

	function commitTextInput(raw: string) {
		if (!text) return;
		const parsed = text.parse(raw);
		const current = sliderRef.current ? Number(sliderRef.current.value) : initialValue;
		commit(parsed == null || Number.isNaN(parsed) ? current : parsed);
	}

	function handleTextBlur(event: FocusEvent<HTMLInputElement>) {
		commitTextInput(event.target.value);
	}

	function handleTextKeyDown(event: KeyboardEvent<HTMLInputElement>) {
		if (event.key === "Enter") commitTextInput(event.currentTarget.value);
	}

	return (
		<div className="mb-3 flex max-w-lg items-center gap-4 px-2.5">
			<div className="flex-1">
				<input
					className="slider-input"
					defaultValue={initialValue}
					id={id}
					max={max}
					min={min}
					name={id}
					onChange={handleSliderChange}
					ref={sliderRef}
					step={step}
					style={{ background: initialBackground }}
					type="range"
				/>

				<div className="flex justify-between px-2.5 py-0 text-xs text-muted">{stepSpans}</div>
			</div>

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

function computeBackground(value: number, min: number, max: number): string {
	const progress = ((value - min) / (max - min)) * 100;
	return `linear-gradient(to right, #00000000 ${progress}%, var(--default) ${progress}%)${GRADIENT_TRACK}`;
}

interface SliderProps {
	readonly defaultValue: number;
	readonly id: string;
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
