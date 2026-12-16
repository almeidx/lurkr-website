import { Skeleton } from "@heroui/react";
import clsx from "clsx";
import { ServerLookup, useServerLookup } from "@/modules/status/server-lookup.tsx";
import { SHARD_HEALTH } from "@/modules/status/shard-health.ts";
import { type Shard, type ShardHealth, shardOfGuild, summarizeShards } from "@/modules/status/shard-status.ts";
import { ShardDisplay } from "@/modules/status/shard.tsx";
import { StatusSummary } from "@/modules/status/status-summary.tsx";

const SHARD_GRID = "grid w-full grid-cols-[repeat(auto-fill,minmax(4rem,1fr))] gap-2 sm:gap-3";
const LEGEND = ["online", "slow", "offline"] as const satisfies ShardHealth[];

export function ShardsContainer({ shards }: { readonly shards: readonly Shard[] }) {
	const lookup = useServerLookup();

	const summary = summarizeShards(shards);
	const highlightedShard = lookup.guildId ? shardOfGuild(shards, lookup.guildId) : undefined;

	return (
		<>
			<StatusSummary summary={summary} totalShards={shards.length} />

			<ServerLookup lookup={lookup} shards={shards} />

			<section aria-labelledby="all-shards" className="flex w-full flex-col gap-4">
				<div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
					<h2 className="text-lg font-bold" id="all-shards">
						All shards
					</h2>

					<ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
						{LEGEND.map((health) => (
							<li className="flex items-center gap-1.5" key={health}>
								<span className={clsx("size-2 rounded-full", SHARD_HEALTH[health].dot)} />
								{summary.counts[health]} {SHARD_HEALTH[health].label.toLowerCase()}
							</li>
						))}
					</ul>
				</div>

				<div className={SHARD_GRID}>
					{shards.map((shard) => (
						<ShardDisplay highlight={shard === highlightedShard} key={shard.shardId} shard={shard} />
					))}
				</div>
			</section>
		</>
	);
}

const SKELETON_SHARDS = 16;

/** The page's sections while the status loads. */
export function ShardsSkeleton() {
	return (
		<>
			<Skeleton className="h-62 w-full rounded-3xl sm:h-50" />
			<Skeleton className="h-45 w-full rounded-3xl" />

			<div className="flex w-full flex-col gap-4">
				<Skeleton className="h-7 w-28 rounded-lg" />

				<div className={SHARD_GRID}>
					{Array.from({ length: SKELETON_SHARDS }, (_, index) => (
						// oxlint-disable-next-line react/no-array-index-key -- a fixed list of placeholders
						<Skeleton className="h-14 rounded-lg" key={index} />
					))}
				</div>
			</div>
		</>
	);
}
