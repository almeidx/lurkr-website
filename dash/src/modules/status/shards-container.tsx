import { Skeleton } from "@heroui/react";
import { useHydrated, useLocation, useNavigate } from "@tanstack/react-router";
import clsx from "clsx";
import { useState } from "react";
import { getShardIdForGuildId } from "@/modules/status/get-shard-id-for-guild-id.ts";
import { ServerLookup } from "@/modules/status/server-lookup.tsx";
import { type Shard, SHARD_HEALTH, type ShardHealth, summarizeShards } from "@/modules/status/shard-status.ts";
import { ShardDisplay } from "@/modules/status/shard.tsx";
import { StatusSummary } from "@/modules/status/status-summary.tsx";
import { isSnowflake } from "@/utils/snowflake.ts";

const SHARD_GRID = "grid w-full grid-cols-[repeat(auto-fill,minmax(4rem,1fr))] gap-2 sm:gap-3";
const LEGEND = ["online", "slow", "offline"] as const satisfies ShardHealth[];

export function ShardsContainer({ shards }: { readonly shards: readonly Shard[] }) {
	const { guildId, setTerm, term } = useServerLookup();

	const summary = summarizeShards(shards);
	const highlightedShard = guildId ? getShardIdForGuildId(guildId, shards.length) : null;

	return (
		<>
			<StatusSummary summary={summary} totalShards={shards.length} />

			<ServerLookup guildId={guildId} onTermChange={setTerm} shards={shards} term={term} />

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
						<ShardDisplay highlight={shard.shardId === highlightedShard} key={shard.shardId} shard={shard} />
					))}
				</div>
			</section>
		</>
	);
}

/**
 * The server looked up, kept in the URL's hash so a link to the page can carry it (`/status#<server id>`). A search
 * param would not do: the router reads a number that long as a float, and loses its last digits. The server never
 * sees a hash, so it is read once hydrated.
 */
function useServerLookup() {
	const navigate = useNavigate();
	const hydrated = useHydrated();
	const hash = useLocation({ select: (location) => location.hash });
	const [typed, setTyped] = useState<string | null>(null);
	const [seenHash, setSeenHash] = useState(hash);

	// A link opened while the page is up changes the hash without loading the page again: it replaces what was typed.
	// The hash this hook writes is what was typed, so it changes nothing.
	if (hash !== seenHash) {
		setSeenHash(hash);
		if (isSnowflake(hash) && hash !== typed) {
			setTyped(null);
		}
	}

	const term = typed ?? (hydrated && isSnowflake(hash) ? hash : "");

	function setTerm(value: string) {
		const next = value.trim();
		setTyped(next);

		const nextHash = isSnowflake(next) ? next : "";
		if (nextHash !== hash) {
			void navigate({ hash: nextHash, hashScrollIntoView: false, replace: true, resetScroll: false, to: "." });
		}
	}

	return { guildId: isSnowflake(term) ? term : null, setTerm, term };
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
