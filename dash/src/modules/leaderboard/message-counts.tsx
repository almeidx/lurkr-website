import {
	Bar,
	BarChart,
	CartesianGrid,
	ResponsiveContainer,
	Tooltip,
	type TooltipContentProps,
	XAxis,
	YAxis,
} from "recharts";
import { formatNumber } from "@/utils/format-number.ts";

// With the axes' own labels, these leave about 20px of card around the chart on every side
const CHART_MARGIN = { bottom: 12, left: 8, right: 28, top: 30 };

export function MessageCounts({ data }: BarsProps) {
	const formattedData = data.map((item) => ({
		...item,
		// Remove the year from the date
		formattedDate: item.date.split("-").slice(1).join("-"),
	}));

	return (
		<ResponsiveContainer className="max-h-96 w-full rounded-2xl bg-surface" height="100%" width="100%">
			<BarChart data={formattedData} margin={CHART_MARGIN}>
				<CartesianGrid stroke="var(--separator-tertiary)" strokeDasharray="3 3" vertical={false} />

				<XAxis
					axisLine={{ stroke: "var(--border-tertiary)" }}
					dataKey="formattedDate"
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
					width={44}
				/>
				<Tooltip content={CustomTooltip} cursor={{ fill: "var(--default)" }} />
				<Bar dataKey="updateCount" fill="var(--accent)" radius={[2, 2, 0, 0]} />
			</BarChart>
		</ResponsiveContainer>
	);
}

function CustomTooltip({ active, payload }: TooltipContentProps) {
	if (active && payload?.length) {
		const data = payload[0]!.payload;
		return (
			<div className="rounded-xl bg-overlay p-2 text-sm text-overlay-foreground shadow-overlay">
				<p>
					<span className="text-muted">Date:</span> <time>{data.date}</time>
				</p>
				<p>
					<span className="text-muted">Message count:</span> {data.updateCount}
				</p>
			</div>
		);
	}
	return null;
}

interface BarsProps {
	events?: boolean;
	data: GetMyMonthlyProgressResponse;
}

export type GetMyMonthlyProgressResponse = {
	date: `${number}-${number}-${number}`;
	value: number;
	updateCount: number;
}[];
