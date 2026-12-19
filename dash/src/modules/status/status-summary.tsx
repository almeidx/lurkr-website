import { Card } from "@heroui/react";
import { typographyVariants } from "@heroui/styles";
import { useHydrated } from "@tanstack/react-router";
import clsx from "clsx";
import { useEffect, useReducer } from "react";
import { SHARD_HEALTH } from "@/modules/status/shard-health.ts";
import { type ShardsSummary, worstHealth } from "@/modules/status/shard-status.ts";
import { dateToRelativeTimeAgo } from "@/utils/date-to-relative-time-ago.ts";
import { formatNumber } from "@/utils/format-number.ts";
import { Time } from "@/utils/time.ts";

export function StatusSummary({ summary, totalShards }: StatusSummaryProps) {
	const health = worstHealth(summary.counts);
	const { headline, icon: Icon, iconClassName, summary: describe } = SHARD_HEALTH[health];

	return (
		<Card className="w-full gap-6 p-6">
			<div className="flex items-start gap-4">
				<Icon aria-hidden className={clsx("size-10 shrink-0", iconClassName)} />

				<div className="flex min-w-0 flex-col gap-1">
					<h2 className={typographyVariants({ type: "h2" }).base()}>{headline}</h2>
					<p className="text-pretty text-muted">{describe(summary.counts[health], totalShards)}</p>
				</div>
			</div>

			<dl className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4">
				<Stat label="Shards online" value={`${totalShards - summary.counts.offline} / ${totalShards}`} />
				<Stat label="Servers" value={formatNumber(summary.guilds)} />
				<Stat label="Members" value={formatNumber(summary.members)} />
				<Stat label="Average ping" value={summary.averagePing === null ? "—" : `${summary.averagePing}ms`} />
			</dl>

			<p className="text-sm text-muted">
				{summary.lastReportAt === null ? null : <LastReport at={summary.lastReportAt} />}
				Refreshes automatically.
			</p>
		</Card>
	);
}

function Stat({ label, value }: { readonly label: string; readonly value: string }) {
	return (
		<div className="flex flex-col-reverse">
			<dt className="text-sm text-muted">{label}</dt>
			<dd className="text-2xl font-extrabold tabular-nums">{value}</dd>
		</div>
	);
}

/** How long ago the bot last reported, kept current. Nothing until hydrated: the server's clock is not the reader's. */
function LastReport({ at }: { readonly at: number }) {
	const hydrated = useHydrated();
	const [, tick] = useReducer((count: number) => count + 1, 0);

	useEffect(() => {
		const interval = setInterval(tick, 10 * Time.Seconds);
		return () => clearInterval(interval);
	}, []);

	if (!hydrated) return null;

	const date = new Date(at);

	return (
		<>
			Last report <time dateTime={date.toISOString()}>{dateToRelativeTimeAgo(date, "en")}</time>.{" "}
		</>
	);
}

interface StatusSummaryProps {
	readonly summary: ShardsSummary;
	readonly totalShards: number;
}
