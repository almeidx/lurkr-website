import clsx from "clsx";
import { ServerLookup, useServerLookup } from "@/modules/status/server-lookup.tsx";
import { SHARD_HEALTH } from "@/modules/status/shard-health.ts";
import { type Shard, type ShardHealth, shardOfGuild, summarizeShards } from "@/modules/status/shard-status.ts";
import { ShardDisplay } from "@/modules/status/shard.tsx";
import { SHARD_GRID_CLASS_NAME } from "@/modules/status/status-page-skeleton.tsx";
import { StatusSummary } from "@/modules/status/status-summary.tsx";

const LEGEND = ["online", "slow", "offline"] as const satisfies ShardHealth[];

export function ShardsContainer({ shards }: { readonly shards: readonly Shard[] }) {
	const { guildId, selectGuild } = useServerLookup();

	const summary = summarizeShards(shards);
	const highlightedShard = guildId ? shardOfGuild(shards, guildId) : undefined;

	return (
		<>
			<StatusSummary summary={summary} totalShards={shards.length} />

			<ServerLookup guildId={guildId} onSelect={selectGuild} shards={shards} />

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

				<div className={SHARD_GRID_CLASS_NAME}>
					{shards.map((shard) => (
						<ShardDisplay highlight={shard === highlightedShard} key={shard.shardId} shard={shard} />
					))}
				</div>
			</section>
		</>
	);
}
