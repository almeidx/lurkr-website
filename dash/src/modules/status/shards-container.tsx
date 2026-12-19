import clsx from "clsx";
import { CutHeading } from "@/components/cut-text.tsx";
import { ServerLookup, useServerLookup } from "@/modules/status/server-lookup.tsx";
import { SHARD_HEALTH } from "@/modules/status/shard-health.ts";
import { type Shard, type ShardHealth, shardOfGuild, summarizeShards } from "@/modules/status/shard-status.ts";
import { ShardDisplay } from "@/modules/status/shard.tsx";
import { SHARD_GRID_CLASS_NAME } from "@/modules/status/status-page-skeleton.tsx";
import { StatusSummary } from "@/modules/status/status-summary.tsx";

const LEGEND = ["online", "slow", "offline"] as const satisfies ShardHealth[];

export function ShardsContainer({ shards }: { readonly shards: readonly Shard[] }) {
	const lookup = useServerLookup();

	const summary = summarizeShards(shards);
	const highlightedShard = lookup.guildId ? shardOfGuild(shards, lookup.guildId) : undefined;

	return (
		<>
			<div className="grid gap-4 lg:grid-cols-2">
				<StatusSummary summary={summary} totalShards={shards.length} />

				<ServerLookup lookup={lookup} shards={shards} />
			</div>

			<section aria-labelledby="all-shards" className="flex w-full flex-col gap-4">
				<div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
					<CutHeading as="h2" id="all-shards" size={2}>
						All shards
					</CutHeading>

					<ul className="flex flex-wrap gap-x-4 gap-y-1 font-semibold">
						{LEGEND.map((health) => (
							<li className="flex items-center gap-1.5" key={health}>
								<span className={clsx("size-3 rounded-full ring-1 ring-foreground/40", SHARD_HEALTH[health].dot)} />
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
