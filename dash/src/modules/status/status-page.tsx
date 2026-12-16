import { useSuspenseQuery } from "@tanstack/react-query";
import ReportProblem from "~icons/material-symbols/warning";
import { statusQueryOptions } from "@/modules/status/api.ts";
import { ShardsContainer } from "@/modules/status/shards-container.tsx";
import { StatusLayout } from "@/modules/status/status-page-skeleton.tsx";

export function StatusPage() {
	const { data } = useSuspenseQuery(statusQueryOptions());

	return (
		<StatusLayout>
			{data ? (
				<ShardsContainer shards={data.shards} />
			) : (
				<div className="flex flex-col items-center justify-center gap-4 text-center">
					<ReportProblem className="size-16 animate-pulse text-warning-soft-foreground" />
					<p className="text-2xl font-bold text-foreground">The bot is unreachable</p>
					<p>We are having trouble connecting to the bot API.</p>
				</div>
			)}
		</StatusLayout>
	);
}
