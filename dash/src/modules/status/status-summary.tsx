import { Card } from "@heroui/react";
import { useHydrated } from "@tanstack/react-router";
import clsx from "clsx";
import { type ComponentType, type SVGProps, useEffect, useReducer } from "react";
import CheckCircle from "~icons/material-symbols/check-circle";
import ErrorIcon from "~icons/material-symbols/error";
import Warning from "~icons/material-symbols/warning";
import type { ShardsSummary } from "@/modules/status/shard-status.ts";
import { dateToRelativeTimeAgo } from "@/utils/date-to-relative-time-ago.ts";
import { formatNumber } from "@/utils/format-number.ts";
import { Time } from "@/utils/time.ts";

export function StatusSummary({ summary, totalShards }: StatusSummaryProps) {
	const { description, icon: Icon, iconClassName, title } = headline(summary, totalShards);

	return (
		<Card className="w-full gap-6 p-6">
			<div className="flex items-start gap-4">
				<Icon aria-hidden className={clsx("size-10 shrink-0", iconClassName)} />

				<div className="flex min-w-0 flex-col gap-1">
					<h2 className="text-xl font-bold text-balance">{title}</h2>
					<p className="text-pretty text-muted">{description}</p>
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

function headline({ counts }: ShardsSummary, totalShards: number): Headline {
	if (counts.offline) {
		return {
			description: `${counts.offline} of ${totalShards} shards ${counts.offline === 1 ? "is" : "are"} offline, so Lurkr is unavailable in some servers. They come back on their own once they reconnect.`,
			icon: ErrorIcon,
			iconClassName: "text-danger",
			title: "Some servers are affected",
		};
	}

	if (counts.slow) {
		return {
			description: `${counts.slow} of ${totalShards} shards ${counts.slow === 1 ? "is" : "are"} responding slowly. Commands may take longer than usual in some servers.`,
			icon: Warning,
			iconClassName: "text-warning",
			title: "Slower than usual",
		};
	}

	return {
		description: "Every shard is online and responding normally.",
		icon: CheckCircle,
		iconClassName: "text-success",
		title: "All systems operational",
	};
}

function Stat({ label, value }: { readonly label: string; readonly value: string }) {
	return (
		<div className="flex flex-col-reverse">
			<dt className="text-sm text-muted">{label}</dt>
			<dd className="text-2xl font-bold tabular-nums">{value}</dd>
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

interface Headline {
	readonly description: string;
	readonly icon: ComponentType<SVGProps<SVGSVGElement>>;
	readonly iconClassName: string;
	readonly title: string;
}

interface StatusSummaryProps {
	readonly summary: ShardsSummary;
	readonly totalShards: number;
}
