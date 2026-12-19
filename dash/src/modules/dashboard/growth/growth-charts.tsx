import type { ReactNode } from "react";
import {
	Area,
	AreaChart,
	Bar,
	BarChart,
	CartesianGrid,
	type DotItemDotProps,
	ReferenceLine,
	ResponsiveContainer,
	Tooltip,
	type TooltipContentProps,
	XAxis,
	YAxis,
} from "recharts";
import { changeFormat, countFormat, formatDay, formatSpan, formatTick } from "@/modules/dashboard/growth/format.ts";
import type { Granularity, GrowthBucket, MemberCountPoint } from "@/modules/dashboard/growth/growth.ts";

const CHART_MARGIN = { bottom: 12, left: 8, right: 20, top: 20 };
const AXIS_LINE = { stroke: "var(--border-tertiary)" };
const AXIS = {
	axisLine: AXIS_LINE,
	stroke: AXIS_LINE.stroke,
	tick: { fill: "var(--muted)", fontSize: 12 },
	tickLine: AXIS_LINE,
};
const AUTO_DOMAIN = ["auto", "auto"];

export function MemberCountChart({ granularity, points }: MemberCountChartProps) {
	return (
		<ResponsiveContainer className="rounded-field bg-surface-secondary" height="100%" width="100%">
			<AreaChart data={points} margin={CHART_MARGIN}>
				<defs>
					<linearGradient id="memberCountGradient" x1="0" x2="0" y1="0" y2="1">
						<stop offset="0%" stopColor="var(--accent)" stopOpacity={0.3} />
						<stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
					</linearGradient>
				</defs>

				<CartesianGrid stroke="var(--separator-tertiary)" strokeDasharray="3 3" vertical={false} />

				<XAxis
					{...AXIS}
					dataKey="date"
					minTickGap={16}
					tickFormatter={(date: MemberCountPoint["date"]) => (date === "now" ? "Now" : formatTick(date, granularity))}
				/>
				<YAxis
					{...AXIS}
					allowDecimals={false}
					domain={AUTO_DOMAIN}
					tickFormatter={(value) => countFormat.format(value)}
					width="auto"
				/>

				<Tooltip content={MemberCountTooltip} cursor={{ stroke: "var(--muted)" }} />

				<Area
					dataKey="count"
					dot={NowDot}
					fill="url(#memberCountGradient)"
					stroke="var(--accent)"
					strokeWidth={2}
					type="linear"
				/>
			</AreaChart>
		</ResponsiveContainer>
	);
}

// With no count stored at 00:00 UTC today, the current count follows a gap, where the line alone would not draw it
function NowDot({ cx, cy, payload }: DotItemDotProps) {
	const { date }: MemberCountPoint = payload;
	return date === "now" ? <circle cx={cx} cy={cy} fill="var(--accent)" r={3} /> : null;
}

function MemberCountTooltip({ active, payload }: TooltipContentProps) {
	if (!active || !payload?.length) return null;
	const point: MemberCountPoint = payload[0]!.payload;

	if (point.date === "now") {
		return (
			<ChartTooltip title="Now">
				<p>{countFormat.format(point.count)} members</p>
			</ChartTooltip>
		);
	}

	return (
		<ChartTooltip title={formatDay(point.date)}>
			<p>
				{point.count === null ? "Not recorded at 00:00 UTC" : `${countFormat.format(point.count)} members at 00:00 UTC`}
			</p>
			{point.change !== null && (
				<p className="text-xs text-muted">{changeFormat.format(point.change)} during the day</p>
			)}
		</ChartTooltip>
	);
}

function ChartTooltip({ children, title }: ChartTooltipProps) {
	return (
		<div className="rounded-xl bg-overlay p-2 text-sm text-overlay-foreground shadow-overlay">
			<p className="text-xs text-muted">{title}</p>
			{children}
		</div>
	);
}

export function GrowthChangeChart({ buckets, granularity }: GrowthChangeChartProps) {
	const data = buckets.map((bucket) => ({
		...bucket,
		fill: bucket.change !== null && bucket.change < 0 ? "var(--danger)" : "var(--success)",
	}));

	return (
		<ResponsiveContainer className="rounded-field bg-surface-secondary" height="100%" width="100%">
			<BarChart data={data} margin={CHART_MARGIN}>
				<CartesianGrid stroke="var(--separator-tertiary)" strokeDasharray="3 3" vertical={false} />

				<XAxis {...AXIS} dataKey="start" minTickGap={16} tickFormatter={(date) => formatTick(date, granularity)} />
				<YAxis {...AXIS} allowDecimals={false} tickFormatter={(value) => countFormat.format(value)} width="auto" />

				<Tooltip content={GrowthChangeTooltip} cursor={{ fill: "var(--default)" }} />
				<ReferenceLine stroke="var(--muted)" y={0} />

				<Bar dataKey="change" radius={[2, 2, 0, 0]} />
			</BarChart>
		</ResponsiveContainer>
	);
}

function GrowthChangeTooltip({ active, payload }: TooltipContentProps) {
	if (!active || !payload?.length) return null;
	const { change, end, start }: GrowthBucket = payload[0]!.payload;

	return (
		<ChartTooltip title={formatSpan(start, end)}>
			<p>{change === null ? "Not recorded" : `${changeFormat.format(change)} members`}</p>
		</ChartTooltip>
	);
}

interface ChartTooltipProps {
	readonly children: ReactNode;
	readonly title: string;
}

interface MemberCountChartProps {
	readonly granularity: Granularity;
	readonly points: readonly MemberCountPoint[];
}

interface GrowthChangeChartProps {
	readonly buckets: readonly GrowthBucket[];
	readonly granularity: Granularity;
}
