import { Description, Label as HeroLabel, ToggleButton, ToggleButtonGroup } from "@heroui/react";
import { type ComponentProps, type ReactNode, useState } from "react";
import { Input } from "@/components/form/input.tsx";
import { Label } from "@/components/form/label.tsx";
import {
	describeXpCurve,
	detectPreset,
	MAX_XP_CURVE_COEFFICIENTS,
	MIN_XP_CURVE_COEFFICIENTS,
	XP_CURVE_PRESET_LABELS,
	XP_CURVE_PRESETS,
	type XpCurve,
	type XpCurvePresetName,
} from "@/modules/xp/xp-curve.ts";

// One for each coefficient a curve may have
const COEFFICIENT_LABELS = [
	"Constant (c₀)",
	"Linear (c₁·n)",
	"Quadratic (c₂·n²)",
	"Cubic (c₃·n³)",
	"Quartic (c₄·n⁴)",
] as const satisfies { length: typeof MAX_XP_CURVE_COEFFICIENTS };

const PRESET_NAMES = Object.keys(XP_CURVE_PRESETS) as XpCurvePresetName[];

const PRESET_OPTIONS: readonly { description: string; label: string; value: XpCurvePresetName | "custom" }[] = [
	...(["lurkr", ...PRESET_NAMES.filter((name) => name !== "lurkr")] as const).map((name) => ({
		description: describeXpCurve(XP_CURVE_PRESETS[name]),
		label: name === "lurkr" ? `${XP_CURVE_PRESET_LABELS[name]} (Default)` : XP_CURVE_PRESET_LABELS[name],
		value: name,
	})),
	{ description: "Define your own polynomial curve", label: "Custom", value: "custom" },
];

/**
 * Which option `value` is shown as: the preset it is, unless it was picked or typed as Custom. That choice is kept with
 * the curve it was made for, and dropped when `value` stops being that curve, such as when a form is reset.
 */
export function useXpCurveSelection(value: XpCurve): XpCurveSelection {
	const [customCurve, setCustomCurve] = useState<XpCurve | null>(null);

	if (
		customCurve &&
		(customCurve.length !== value.length || customCurve.some((coefficient, index) => coefficient !== value[index]))
	) {
		setCustomCurve(null);
	}

	return { selected: customCurve ? "custom" : detectPreset(value), setCustomCurve };
}

/**
 * Picks an XP curve: one of the presets, or the coefficients of a custom one. It doesn't check the curve; show
 * `xpCurveError` next to it.
 */
export function XpCurvePicker(props: XpCurvePickerProps) {
	return <ControlledXpCurvePicker {...props} selection={useXpCurveSelection(props.value)} />;
}

/** An `XpCurvePicker` for a parent that shows the selected option too, and so calls `useXpCurveSelection` itself. */
export function ControlledXpCurvePicker({
	inputProps,
	label,
	onChange,
	selection: { selected, setCustomCurve },
	value,
}: ControlledXpCurvePickerProps) {
	function handlePresetChange(preset: XpCurvePresetName | "custom") {
		// Custom starts from the curve picked last
		if (preset === "custom") {
			setCustomCurve(value);
			return;
		}

		setCustomCurve(null);
		onChange([...XP_CURVE_PRESETS[preset]]);
	}

	function handleCoefficientChange(index: number, typed: string) {
		const next = [...value];
		while (next.length <= index) next.push(0);
		next[index] = parseCoefficient(typed);
		while (next.length > MIN_XP_CURVE_COEFFICIENTS && next.at(-1) === 0) next.pop();
		// Typing a preset's coefficients doesn't take the inputs away
		setCustomCurve(next);
		onChange(next);
	}

	return (
		<div className="flex flex-col gap-6">
			<div className="flex flex-col gap-3">
				{label}

				<ToggleButtonGroup
					aria-label="XP curve preset"
					className="flex-wrap justify-start"
					disallowEmptySelection
					isDetached
					onSelectionChange={(keys) => {
						const [preset] = keys;
						if (preset) handlePresetChange(preset as XpCurvePresetName | "custom");
					}}
					selectedKeys={[selected]}
					selectionMode="single"
				>
					{PRESET_OPTIONS.map((option) => (
						<ToggleButton id={option.value} key={option.value}>
							{option.label}
						</ToggleButton>
					))}
				</ToggleButtonGroup>

				<Description>{PRESET_OPTIONS.find((option) => option.value === selected)?.description}</Description>
			</div>

			{selected === "custom" && (
				<div className="flex flex-col gap-3">
					<Label sub={`${MIN_XP_CURVE_COEFFICIENTS}-${MAX_XP_CURVE_COEFFICIENTS} coefficients`}>
						Polynomial coefficients
					</Label>

					<div className="flex flex-wrap gap-3">
						{COEFFICIENT_LABELS.map((coefficientLabel, index) => (
							<CoefficientInput
								coefficient={value[index]}
								index={index}
								inputProps={inputProps}
								key={coefficientLabel}
								label={coefficientLabel}
								onChange={(typed) => handleCoefficientChange(index, typed)}
							/>
						))}
					</div>
				</div>
			)}
		</div>
	);
}

/**
 * A coefficient as typed, which the curve can't hold: `-` or `1.` while typing, or a trailing 0 the curve drops. The
 * text is kept, and replaced only when the curve's coefficient stops being what it stands for.
 */
function CoefficientInput({ coefficient, index, inputProps, label, onChange }: CoefficientInputProps) {
	const text = coefficient === undefined ? "" : String(coefficient);
	const [typed, setTyped] = useState(text);

	if (parseCoefficient(typed) !== (coefficient ?? 0)) {
		setTyped(text);
	}

	return (
		<div className="flex flex-col gap-1">
			<HeroLabel htmlFor={`xpCurveCoeff${index}`}>{label}</HeroLabel>
			<Input
				{...inputProps}
				className="w-28 min-w-0!"
				id={`xpCurveCoeff${index}`}
				onChange={(newValue) => {
					setTyped(newValue);
					onChange(newValue);
				}}
				placeholder="0"
				step="any"
				type="number"
				value={typed}
			/>
		</div>
	);
}

/** The coefficient `typed` stands for: 0 until there is a number in it. */
function parseCoefficient(typed: string): number {
	return Number.parseFloat(typed) || 0;
}

interface XpCurveSelection {
	readonly selected: XpCurvePresetName | "custom";
	/** Shows this curve as Custom even if it is a preset's, or with `null`, as what it is. */
	setCustomCurve(curve: XpCurve | null): void;
}

/** What every coefficient input takes: the error to point to, and the form's blur handler. */
type CoefficientAttributes = Pick<ComponentProps<"input">, "aria-describedby" | "aria-invalid" | "onBlur">;

interface XpCurvePickerProps {
	readonly inputProps?: CoefficientAttributes | undefined;
	/** Shown above the presets. */
	readonly label: ReactNode;
	onChange(curve: number[]): void;
	readonly value: XpCurve;
}

interface ControlledXpCurvePickerProps extends XpCurvePickerProps {
	readonly selection: XpCurveSelection;
}

interface CoefficientInputProps {
	/** `undefined` past the end of the curve. */
	readonly coefficient: number | undefined;
	readonly index: number;
	readonly inputProps: CoefficientAttributes | undefined;
	readonly label: string;
	onChange(value: string): void;
}
