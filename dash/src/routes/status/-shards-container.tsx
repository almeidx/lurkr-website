import { SearchField, Skeleton } from "@heroui/react";
import { useState } from "react";
import { getShardIdForGuildId } from "@/utils/get-shard-id-for-guild-id.ts";
import { isSnowflake } from "@/utils/is-snowflake.ts";
import { type Shard, ShardDisplay } from "./-shard.tsx";

export function ShardsContainer({ shards, totalShards }: ShardsContainerProps) {
	const [guildId, setGuildId] = useState("");

	const highlightedShard = guildId && isSnowflake(guildId) ? getShardIdForGuildId(guildId, totalShards) : null;

	return (
		<>
			<SearchField aria-label="Find your shard" className="w-full max-w-md" onChange={setGuildId} value={guildId}>
				<SearchField.Group>
					<SearchField.SearchIcon />
					<SearchField.Input maxLength={19} minLength={16} placeholder="Enter a server id to find your shard…" />
					<SearchField.ClearButton isDisabled={guildId === ""} />
				</SearchField.Group>
			</SearchField>

			<div className="flex w-full flex-wrap items-center justify-center gap-x-7.5 gap-y-5">
				{shards.map((shard) => (
					<ShardDisplay key={`shard-${shard.shardId}`} {...shard} highlight={shard.shardId === highlightedShard} />
				))}
			</div>
		</>
	);
}

const SKELETON_SHARDS = 16;

/** The search box and the shards while they load. */
export function ShardsSkeleton() {
	return (
		<>
			<Skeleton className="h-9 w-full max-w-md rounded-field" />

			<div className="flex w-full flex-wrap items-center justify-center gap-x-7.5 gap-y-5">
				{Array.from({ length: SKELETON_SHARDS }, (_, index) => (
					// oxlint-disable-next-line react/no-array-index-key -- a fixed list of placeholders
					<Skeleton className="size-14 rounded-2xl" key={index} />
				))}
			</div>
		</>
	);
}

interface ShardsContainerProps {
	readonly shards: Shard[];
	readonly totalShards: number;
}
