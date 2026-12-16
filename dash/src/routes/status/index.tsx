import { Typography } from "@heroui/react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import ReportProblem from "~icons/material-symbols/warning";
import { pageHead } from "@/lib/head.ts";
import { prefetch } from "@/lib/query-client.ts";
import { statusQueryOptions } from "@/modules/status/api.ts";
import { ShardsContainer, ShardsSkeleton } from "@/modules/status/shards-container.tsx";

export const Route = createFileRoute("/status/")({
	component: Status,
	head: () =>
		pageHead({
			description: "Check if the bot is online in your server or is currently having issues!",
			title: "Status",
		}),
	loader: ({ context }) => prefetch(context.queryClient, statusQueryOptions()),
	pendingComponent: StatusPending,
});

function Status() {
	const { data } = useSuspenseQuery(statusQueryOptions());

	return (
		<StatusPage>
			{data ? (
				<ShardsContainer shards={data.shards} />
			) : (
				<div className="flex flex-col items-center justify-center gap-4 text-center">
					<ReportProblem className="size-16 animate-pulse text-warning-soft-foreground" />
					<p className="text-2xl font-bold text-foreground">The bot is unreachable</p>
					<p>We are having trouble connecting to the bot API.</p>
				</div>
			)}
		</StatusPage>
	);
}

function StatusPending() {
	return (
		<StatusPage>
			<ShardsSkeleton />
		</StatusPage>
	);
}

function StatusPage({ children }: { readonly children: ReactNode }) {
	return (
		<div className="mx-auto flex w-full max-w-4xl flex-col items-center justify-center gap-10 px-4 py-12 text-foreground">
			<header className="flex flex-col items-center justify-center gap-4 text-center">
				<Typography
					align="center"
					className="bg-linear-to-br from-foreground to-foreground/50 bg-clip-text text-transparent"
					type="h1"
				>
					Bot Status
				</Typography>

				<p className="max-w-lg text-center text-xl leading-relaxed tracking-tight text-muted">
					Check if the bot is online or having issues in your server!
				</p>
			</header>

			<div className="flex w-full flex-col items-center gap-8">{children}</div>
		</div>
	);
}
