import { Description, Label as HeroLabel, ToggleButton, ToggleButtonGroup } from "@heroui/react";
import { type ComponentProps, type ReactNode, useState } from "react";
import { Input } from "@/components/form/input.tsx";
import { Label } from "@/components/form/label.tsx";
import {
	MAX_XP_CURVE_COEFFICIENTS,
	MIN_XP_CURVE_COEFFICIENTS,
	XP_CURVE_PRESETS,
	type XpCurvePresetName,
} from "@/modules/dashboard/limits.ts";
import { describeXpCurve } from "@/modules/xp-curve/xp-curve.ts";

const COEFFICIENT_LABELS = ["Constant (c₀)", "Linear (c₁·n)", "Quadratic (c₂·n²)", "Cubic (c₃·n³)", "Quartic (c₄·n⁴)"];

export const PRESET_LABELS: Record<XpCurvePresetName, string> = {
	amari: "Amari",
	lurkr: "Lurkr",
	mee6: "MEE6",
};

const PRESET_NAMES = Object.keys(XP_CURVE_PRESETS) as XpCurvePresetName[];

const PRESET_OPTIONS: readonly { description: string; label: string; value: XpCurvePresetName | "custom" }[] = [
	...(["lurkr", ...PRESET_NAMES.filter((name) => name !== "lurkr")] as const).map((name) => ({
		description: describeXpCurve(XP_CURVE_PRESETS[name]),
		label: name === "lurkr" ? `${PRESET_LABELS[name]} (Default)` : PRESET_LABELS[name],
		value: name,
	})),
	{ description: "Define your own polynomial curve", label: "Custom", value: "custom" },
];

/** The preset `coefficients` are, or `"custom"` for any other curve. */
export function detectPreset(coefficients: readonly number[]): XpCurvePresetName | "custom" {
	for (const [name, preset] of Object.entries(XP_CURVE_PRESETS)) {
		if (coefficients.length !== preset.length) continue;
		if (coefficients.every((coeff, i) => Math.abs(coeff - preset[i]!) < 0.0001)) {
			return name as XpCurvePresetName;
		}
	}
	return "custom";
}

/**
 * Picks an XP curve: one of the presets, or the coefficients of a custom one. It doesn't check the curve; show
 * `xpCurveError` next to it.
 */
export function XpCurvePicker({ inputProps, label, onChange, value }: XpCurvePickerProps) {
	const [selectedPreset, setSelectedPreset] = useState(() => detectPreset(value));

	function handlePresetChange(preset: XpCurvePresetName | "custom") {
		setSelectedPreset(preset);
		// Custom starts from the curve picked last
		if (preset !== "custom") {
			onChange([...XP_CURVE_PRESETS[preset]]);
		}
	}

	function handleCoefficientChange(index: number, typed: string) {
		const num = typed === "" || typed === "-" ? 0 : Number.parseFloat(typed);
		const next = [...value];
		while (next.length <= index) next.push(0);
		next[index] = Number.isNaN(num) ? 0 : num;
		while (next.length > MIN_XP_CURVE_COEFFICIENTS && next.at(-1) === 0) next.pop();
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
					selectedKeys={[selectedPreset]}
					selectionMode="single"
				>
					{PRESET_OPTIONS.map((option) => (
						<ToggleButton id={option.value} key={option.value}>
							{option.label}
						</ToggleButton>
					))}
				</ToggleButtonGroup>

				<Description>{PRESET_OPTIONS.find((option) => option.value === selectedPreset)?.description}</Description>
			</div>

			{selectedPreset === "custom" && (
				<div className="flex flex-col gap-3">
					<Label sub={`${MIN_XP_CURVE_COEFFICIENTS}-${MAX_XP_CURVE_COEFFICIENTS} coefficients`}>
						Polynomial coefficients
					</Label>

					<div className="flex flex-wrap gap-3">
						{COEFFICIENT_LABELS.map((coefficientLabel, index) => (
							<CoefficientInput
								index={index}
								initialValue={value[index]}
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
 * A coefficient as typed, which the curve can't hold: `-` or `1.` while typing, or a trailing 0 the curve drops. It
 * starts from the curve when Custom is picked.
 */
function CoefficientInput({ index, initialValue, inputProps, label, onChange }: CoefficientInputProps) {
	const [value, setValue] = useState(initialValue === undefined ? "" : String(initialValue));

	return (
		<div className="flex flex-col gap-1">
			<HeroLabel htmlFor={`xpCurveCoeff${index}`}>{label}</HeroLabel>
			<Input
				{...inputProps}
				className="w-28 min-w-0!"
				id={`xpCurveCoeff${index}`}
				onChange={(newValue) => {
					setValue(newValue);
					onChange(newValue);
				}}
				placeholder="0"
				step="any"
				type="number"
				value={value}
			/>
		</div>
	);
}

/** What every coefficient input takes: the error to point to, and the form's blur handler. */
type CoefficientAttributes = Pick<ComponentProps<"input">, "aria-describedby" | "aria-invalid" | "onBlur">;

interface XpCurvePickerProps {
	readonly inputProps?: CoefficientAttributes | undefined;
	/** Shown above the presets. */
	readonly label: ReactNode;
	onChange(curve: number[]): void;
	readonly value: readonly number[];
}

interface CoefficientInputProps {
	readonly index: number;
	readonly initialValue: number | undefined;
	readonly inputProps: CoefficientAttributes | undefined;
	readonly label: string;
	onChange(value: string): void;
}
