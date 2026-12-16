import { useSuspenseQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import ReportProblem from "~icons/material-symbols/warning";
import { PageHeader } from "@/components/page-header.tsx";
import { statusQueryOptions } from "@/modules/status/api.ts";
import { ShardsContainer, ShardsSkeleton } from "@/modules/status/shards-container.tsx";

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

export function StatusPageSkeleton() {
	return (
		<StatusLayout>
			<ShardsSkeleton />
		</StatusLayout>
	);
}

function StatusLayout({ children }: { readonly children: ReactNode }) {
	return (
		<div className="mx-auto flex w-full max-w-4xl flex-col items-center justify-center gap-10 px-4 py-12 text-foreground">
			<PageHeader title="Bot Status">Check if the bot is online or having issues in your server!</PageHeader>

			<div className="flex w-full flex-col items-center gap-8">{children}</div>
		</div>
	);
}
