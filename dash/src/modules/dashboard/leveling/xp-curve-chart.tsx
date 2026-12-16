import { Button } from "@heroui/react";
import { useMemo, useState } from "react";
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
import { shownXp } from "@/modules/dashboard/leveling/xp-curve.tsx";
import { XP_CURVE_PRESETS, type XpCurvePresetName } from "@/modules/dashboard/limits.ts";
import { PRESET_LABELS } from "@/modules/xp-curve/xp-curve-picker.tsx";
import { formatNumber } from "@/utils/format-number.ts";

const CHART_LEVELS = [1, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100];

const PRESET_COLORS: Record<XpCurvePresetName, string> = {
	amari: "#f59e0b",
	lurkr: "#22c55e",
	mee6: "#a855f7",
};

const PRESET_NAMES = Object.keys(XP_CURVE_PRESETS) as XpCurvePresetName[];

export default function XpCurveChart({ coefficients, height, isInvalid }: XpCurveChartProps) {
	const [showComparison, setShowComparison] = useState(false);

	const chartData = useMemo(
		() =>
			CHART_LEVELS.map((level) => {
				const point: Record<string, number> = {
					active: isInvalid ? 0 : shownXp(coefficients, level),
					level,
				};
				if (showComparison) {
					for (const name of PRESET_NAMES) {
						point[name] = shownXp(XP_CURVE_PRESETS[name], level);
					}
				}
				return point;
			}),
		[coefficients, isInvalid, showComparison],
	);

	return (
		<div className="flex flex-col gap-2">
			<Button className="self-end" onPress={() => setShowComparison((prev) => !prev)} size="sm" variant="tertiary">
				{showComparison ? "Hide" : "Compare"} presets
			</Button>

			<ResponsiveContainer className="rounded-2xl bg-surface-secondary" height={height} width="100%">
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

interface XpCurveChartProps {
	readonly coefficients: readonly number[];
	readonly height: number;
	readonly isInvalid: boolean;
}
