import { Typography } from "@heroui/react";
import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import ReportProblem from "~icons/material-symbols/warning";
import { pageHead } from "@/lib/head.ts";
import { cachedPublicGet } from "@/lib/public-cache.ts";
import { Time } from "@/utils/time.ts";
import type { Shard } from "./-shard.tsx";
import { ShardsContainer } from "./-shards-container.tsx";

const STATUS_MAX_AGE_SECONDS = 30;

const getStatus = createServerFn().handler(async () => {
	try {
		return await cachedPublicGet<StatusResponse>("status", STATUS_MAX_AGE_SECONDS);
	} catch {
		return null;
	}
});

export const Route = createFileRoute("/status/")({
	component: Status,
	head: () =>
		pageHead({
			description: "Check if the bot is online in your server or is currently having issues!",
			title: "Status",
		}),
	loader: async () => getStatus(),
	staleTime: STATUS_MAX_AGE_SECONDS * Time.Seconds,
});

function Status() {
	const data = Route.useLoaderData();

	return (
		<div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-center gap-12 px-4 py-12 text-foreground">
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

			<div className="flex w-full flex-col items-center gap-10">
				{data ? (
					<ShardsContainer shards={data.shards} totalShards={data.totalShards} />
				) : (
					<div className="flex flex-col items-center justify-center gap-4 text-center">
						<ReportProblem className="size-16 animate-pulse text-warning-soft-foreground" />
						<p className="text-2xl font-bold text-foreground">The bot is unreachable</p>
						<p>We are having trouble connecting to the bot API.</p>
					</div>
				)}
			</div>
		</div>
	);
}

interface StatusResponse {
	shards: Shard[];
	totalShards: number;
}
