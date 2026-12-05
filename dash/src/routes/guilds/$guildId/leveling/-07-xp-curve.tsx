import { Button, Description, Disclosure, Label as HeroLabel, ToggleButton, ToggleButtonGroup } from "@heroui/react";
import { lazy, Suspense, useCallback, useMemo, useState } from "react";
import { Input } from "@/components/dashboard/Input.tsx";
import { Label } from "@/components/dashboard/Label.tsx";
import {
	MAX_XP_CURVE_COEFFICIENTS,
	MIN_XP_CURVE_COEFFICIENTS,
	XP_CURVE_PRESETS,
	type XpCurvePresetName,
} from "@/lib/guild-config.ts";
import type { SettingField } from "@/lib/setting-field.ts";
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

export function XpCurve({ defaultValue }: XpCurveProps) {
	const initialPreset = detectPreset(defaultValue);
	const [selectedPreset, setSelectedPreset] = useState<XpCurvePresetName | "custom">(initialPreset);
	const [coefficients, setCoefficients] = useState<number[]>([...defaultValue]);

	const activeCoefficients = useMemo(
		() => (selectedPreset === "custom" ? coefficients : [...XP_CURVE_PRESETS[selectedPreset]]),
		[selectedPreset, coefficients],
	);

	const validationError = useMemo(() => xpCurveError(activeCoefficients), [activeCoefficients]);

	const [hasOpenedChart, setHasOpenedChart] = useState(false);

	const handlePresetChange = useCallback((preset: XpCurvePresetName | "custom") => {
		setSelectedPreset(preset);
		if (preset !== "custom") {
			setCoefficients([...XP_CURVE_PRESETS[preset]]);
		}
	}, []);

	const handleCoefficientChange = useCallback((index: number, value: string) => {
		const num = value === "" || value === "-" ? 0 : Number.parseFloat(value);
		setCoefficients((prev) => {
			const next = [...prev];
			if (index >= next.length) {
				while (next.length <= index) next.push(0);
			}
			next[index] = Number.isNaN(num) ? 0 : num;
			while (next.length > MIN_XP_CURVE_COEFFICIENTS && next.at(-1) === 0) next.pop();
			return next;
		});
		setSelectedPreset("custom");
	}, []);

	return (
		<div className="flex flex-col gap-6">
			<input name={"xpCurve" satisfies SettingField} type="hidden" value={JSON.stringify(activeCoefficients)} />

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
							<div className="flex flex-col gap-1" key={label}>
								<HeroLabel htmlFor={`xpCurveCoeff${index}`}>{label}</HeroLabel>
								<Input
									className="w-28 min-w-0!"
									defaultValue={coefficients[index] ?? ""}
									id={`xpCurveCoeff${index}`}
									name={null}
									onChange={(e) => handleCoefficientChange(index, e.target.value)}
									placeholder="0"
									step="any"
									type="number"
								/>
							</div>
						))}
					</div>

					{validationError && <p className="text-xs text-danger-soft-foreground">{validationError}</p>}
				</div>
			)}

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
								<XpCurveChart
									coefficients={activeCoefficients}
									height={CHART_HEIGHT}
									isInvalid={validationError !== null}
								/>
							</Suspense>
						)}
					</Disclosure.Body>
				</Disclosure.Content>
			</Disclosure>

			<div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
				{SUMMARY_LEVELS.map((level) => (
					<span key={level}>
						Level {level}: {formatNumber(shownXp(activeCoefficients, level))} XP
					</span>
				))}
			</div>
		</div>
	);
}

interface XpCurveProps {
	readonly defaultValue: number[];
}
