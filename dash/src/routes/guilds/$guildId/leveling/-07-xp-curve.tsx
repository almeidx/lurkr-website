import { Button, Description, Disclosure, Label as HeroLabel, ToggleButton, ToggleButtonGroup } from "@heroui/react";
import type { AnyFieldApi } from "@tanstack/react-form";
import { lazy, Suspense, useState } from "react";
import { fieldAria, FieldError } from "@/components/dashboard/FieldError.tsx";
import { Input } from "@/components/dashboard/Input.tsx";
import { Label } from "@/components/dashboard/Label.tsx";
import {
	MAX_XP_CURVE_COEFFICIENTS,
	MIN_XP_CURVE_COEFFICIENTS,
	XP_CURVE_PRESETS,
	type XpCurvePresetName,
} from "@/lib/guild-config.ts";
import { describeXpCurve, xpCurveError, xpForLevel } from "@/lib/xp-curve.ts";
import { formatNumber } from "@/utils/format-number.ts";

const XpCurveChart = lazy(async () => import("./-xp-curve-chart.tsx"));

const COEFFICIENT_LABELS = ["Constant (c₀)", "Linear (c₁·n)", "Quadratic (c₂·n²)", "Cubic (c₃·n³)", "Quartic (c₄·n⁴)"];
const CHART_HEIGHT = 280;
const SUMMARY_LEVELS = [1, 10, 50, 100];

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

/** An invalid custom curve can go negative; that is shown as 0. */
export function shownXp(curve: readonly number[], level: number) {
	return Math.max(0, xpForLevel(curve, level));
}

function detectPreset(coefficients: readonly number[]): XpCurvePresetName | "custom" {
	for (const [name, preset] of Object.entries(XP_CURVE_PRESETS)) {
		if (coefficients.length !== preset.length) continue;
		if (coefficients.every((coeff, i) => Math.abs(coeff - preset[i]!) < 0.0001)) {
			return name as XpCurvePresetName;
		}
	}
	return "custom";
}

export function XpCurve({ field }: { readonly field: AnyFieldApi }) {
	const coefficients: number[] = field.state.value;
	const [selectedPreset, setSelectedPreset] = useState(() => detectPreset(coefficients));
	const [hasOpenedChart, setHasOpenedChart] = useState(false);

	const validationError = xpCurveError(coefficients);

	function handlePresetChange(preset: XpCurvePresetName | "custom") {
		setSelectedPreset(preset);
		// Custom starts from the curve picked last
		if (preset !== "custom") {
			field.handleChange([...XP_CURVE_PRESETS[preset]]);
		}
	}

	function handleCoefficientChange(index: number, value: string) {
		const num = value === "" || value === "-" ? 0 : Number.parseFloat(value);
		const next: number[] = [...field.state.value];
		while (next.length <= index) next.push(0);
		next[index] = Number.isNaN(num) ? 0 : num;
		while (next.length > MIN_XP_CURVE_COEFFICIENTS && next.at(-1) === 0) next.pop();
		field.handleChange(next);
	}

	return (
		<div className="flex flex-col gap-6">
			<div className="flex flex-col gap-3">
				<Label>Select a preset or customize the XP curve…</Label>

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
						{COEFFICIENT_LABELS.map((label, index) => (
							<CoefficientInput
								field={field}
								index={index}
								initialValue={coefficients[index]}
								key={label}
								label={label}
								onChange={(value) => handleCoefficientChange(index, value)}
							/>
						))}
					</div>
				</div>
			)}

			<FieldError field={field} />

			<Disclosure onExpandedChange={(isExpanded) => isExpanded && setHasOpenedChart(true)}>
				<Disclosure.Heading>
					<Button fullWidth slot="trigger" variant="secondary">
						XP required per level
						<Disclosure.Indicator />
					</Button>
				</Disclosure.Heading>

				<Disclosure.Content>
					<Disclosure.Body className="-mx-2">
						{/* Mounted on first open, so the chart library is only downloaded when someone looks at it */}
						{hasOpenedChart && (
							<Suspense
								fallback={<div className="rounded-2xl bg-surface-secondary" style={{ height: CHART_HEIGHT }} />}
							>
								<XpCurveChart coefficients={coefficients} height={CHART_HEIGHT} isInvalid={validationError !== null} />
							</Suspense>
						)}
					</Disclosure.Body>
				</Disclosure.Content>
			</Disclosure>

			<div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
				{SUMMARY_LEVELS.map((level) => (
					<span key={level}>
						Level {level}: {formatNumber(shownXp(coefficients, level))} XP
					</span>
				))}
			</div>
		</div>
	);
}

/**
 * A coefficient as typed, which the curve can't hold: `-` or `1.` while typing, or a trailing 0 the curve drops. It
 * starts from the curve when Custom is picked.
 */
function CoefficientInput({ field, index, initialValue, label, onChange }: CoefficientInputProps) {
	const [value, setValue] = useState(initialValue === undefined ? "" : String(initialValue));

	return (
		<div className="flex flex-col gap-1">
			<HeroLabel htmlFor={`xpCurveCoeff${index}`}>{label}</HeroLabel>
			<Input
				{...fieldAria(field)}
				className="w-28 min-w-0!"
				id={`xpCurveCoeff${index}`}
				onBlur={field.handleBlur}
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

interface CoefficientInputProps {
	readonly field: AnyFieldApi;
	readonly index: number;
	readonly initialValue: number | undefined;
	readonly label: string;
	onChange(value: string): void;
}
