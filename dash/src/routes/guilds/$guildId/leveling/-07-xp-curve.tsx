import { Button, Description, Label as HeroLabel, ToggleButton, ToggleButtonGroup } from "@heroui/react";
import { useCallback, useMemo, useState } from "react";
import {
	Area,
	CartesianGrid,
	ComposedChart,
	Line,
	ResponsiveContainer,
	Tooltip,
	type TooltipContentProps,
	XAxis,
	YAxis,
} from "recharts";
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

const COEFFICIENT_LABELS = ["Constant (c₀)", "Linear (c₁·n)", "Quadratic (c₂·n²)", "Cubic (c₃·n³)", "Quartic (c₄·n⁴)"];
const CHART_LEVELS = [1, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100];
const SUMMARY_LEVELS = [1, 10, 50, 100];

const PRESET_COLORS: Record<XpCurvePresetName, string> = {
	amari: "#f59e0b",
	lurkr: "#22c55e",
	mee6: "#a855f7",
};

const PRESET_LABELS: Record<XpCurvePresetName, string> = {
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
function shownXp(curve: readonly number[], level: number) {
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

	const [showComparison, setShowComparison] = useState(false);

	const chartData = useMemo(
		() =>
			CHART_LEVELS.map((level) => {
				const point: Record<string, number> = {
					active: validationError ? 0 : shownXp(activeCoefficients, level),
					level,
				};
				if (showComparison) {
					for (const name of PRESET_NAMES) {
						point[name] = shownXp(XP_CURVE_PRESETS[name], level);
					}
				}
				return point;
			}),
		[activeCoefficients, validationError, showComparison],
	);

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
			<input name="xpCurve" type="hidden" value={JSON.stringify(activeCoefficients)} />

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

			<div className="flex flex-col gap-2">
				<div className="flex items-center justify-between">
					<Label small>XP required per level</Label>

					<Button onPress={() => setShowComparison((prev) => !prev)} size="sm" variant="tertiary">
						{showComparison ? "Hide" : "Compare"} presets
					</Button>
				</div>

				<ResponsiveContainer className="rounded-2xl bg-surface-secondary" height={280} width="100%">
					<ComposedChart data={chartData} margin={{ bottom: 20, left: 50, right: 20, top: 20 }}>
						<defs>
							<linearGradient id="xpGradient" x1="0" x2="0" y1="0" y2="1">
								<stop offset="0%" stopColor="var(--accent)" stopOpacity={0.3} />
								<stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
							</linearGradient>
						</defs>

						<CartesianGrid stroke="var(--separator-tertiary)" strokeDasharray="3 3" vertical={false} />

						<XAxis
							axisLine={{ stroke: "var(--border-tertiary)" }}
							dataKey="level"
							label={{ fill: "var(--muted)", offset: -10, position: "insideBottom", value: "Level" }}
							stroke="var(--border-tertiary)"
							tick={{ fill: "var(--muted)", fontSize: 12 }}
							tickLine={{ stroke: "var(--border-tertiary)" }}
						/>
						<YAxis
							axisLine={{ stroke: "var(--border-tertiary)" }}
							stroke="var(--border-tertiary)"
							tick={{ fill: "var(--muted)", fontSize: 12 }}
							tickFormatter={(value) => formatNumber(value)}
							tickLine={{ stroke: "var(--border-tertiary)" }}
							width={60}
						/>

						<Tooltip
							// oxlint-disable-next-line react/no-unstable-nested-components -- recharts render callback, invoked as a function rather than rendered as a component
							content={(props) => <XpCurveTooltip {...props} showComparison={showComparison} />}
							cursor={{ stroke: "var(--muted)" }}
						/>

						{showComparison &&
							PRESET_NAMES.map((name) => (
								<Line
									dataKey={name}
									dot={false}
									key={name}
									stroke={PRESET_COLORS[name]}
									strokeDasharray="6 3"
									strokeOpacity={0.4}
									strokeWidth={1.5}
									type="monotone"
								/>
							))}

						<Area dataKey="active" fill="url(#xpGradient)" stroke="var(--accent)" strokeWidth={2} type="monotone" />
					</ComposedChart>
				</ResponsiveContainer>

				{showComparison && (
					<div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
						<span className="flex items-center gap-1.5">
							<span className="inline-block h-0.5 w-4 rounded bg-accent" />
							Active
						</span>
						{PRESET_NAMES.map((name) => (
							<span className="flex items-center gap-1.5" key={name}>
								<span
									className="inline-block h-0.5 w-4 rounded opacity-50"
									style={{ background: PRESET_COLORS[name], borderStyle: "dashed" }}
								/>
								{PRESET_LABELS[name]}
							</span>
						))}
					</div>
				)}
			</div>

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

function XpCurveTooltip({ active, payload, showComparison }: TooltipContentProps & { showComparison: boolean }) {
	if (!active || !payload?.length) return null;
	const data = payload[0]!.payload;
	return (
		<div className="flex flex-col gap-1 rounded-xl bg-overlay p-2 text-overlay-foreground shadow-overlay">
			<p className="mb-0.5 text-xs text-muted">Level {data.level}</p>
			<p className="text-sm">
				<span className="mr-1.5 inline-block size-2 rounded-full bg-accent" />
				{formatNumber(data.active)} XP
			</p>
			{showComparison &&
				PRESET_NAMES.map((name) => (
					<p className="text-xs text-muted" key={name}>
						<span className="mr-1.5 inline-block size-1.5 rounded-full" style={{ background: PRESET_COLORS[name] }} />
						{PRESET_LABELS[name]}: {formatNumber(data[name])} XP
					</p>
				))}
		</div>
	);
}

interface XpCurveProps {
	readonly defaultValue: number[];
}
