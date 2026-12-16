import type { Snowflake } from "@/utils/snowflake.ts";

export function getShardIdForGuildId(guildId: Snowflake, shardCount: number) {
	return Number(BigInt(guildId) >> 22n) % shardCount;
}
