import { dateToRelativeTimeAgo } from "@/utils/date-to-relative-time-ago.ts";
import { prettySeconds } from "@/utils/pretty-seconds.ts";
import type { Snowflake } from "@/utils/snowflake.ts";

export interface Shard {
	readonly guilds: number;
	readonly members: number;
	/** Whether the shard reported recently. The numbers of an offline shard are all 0. */
	readonly online: boolean;
	readonly ping: number;
	readonly shardId: number;
	/** When the shard last reported, if it ever did. */
	readonly updatedAt: string | null;
	readonly uptime: number;
}

export type ShardHealth = "offline" | "online" | "slow";

const SLOW_PING_MS = 200;

export function shardHealth(shard: Shard): ShardHealth {
	if (!shard.online) return "offline";
	return shard.ping > SLOW_PING_MS ? "slow" : "online";
}

/** The worst state any of the counted shards is in. */
export function worstHealth(counts: Readonly<Record<ShardHealth, number>>): ShardHealth {
	if (counts.offline) return "offline";
	return counts.slow ? "slow" : "online";
}

/** The shard that handles a server, or `undefined` when there are no shards. */
export function shardOfGuild(shards: readonly Shard[], guildId: Snowflake): Shard | undefined {
	return shards[Number(BigInt(guildId) >> 22n) % shards.length];
}

/** A shard's ping as text, or `null` when it has none to show: offline, or not measured yet after a restart. */
export function formatPing(shard: Shard) {
	return shard.online && shard.ping > 0 ? `${Math.round(shard.ping)}ms` : null;
}

export function formatUptime(shard: Shard) {
	return prettySeconds(Math.trunc(shard.uptime / 1_000));
}

/** When a shard last reported, counted from now, or `null` when it never did. For the browser: its clock is the reader's. */
export function formatLastSeen(shard: Shard) {
	return shard.updatedAt ? `Last seen ${dateToRelativeTimeAgo(new Date(shard.updatedAt), "en")}` : null;
}

export function summarizeShards(shards: readonly Shard[]): ShardsSummary {
	const counts: Record<ShardHealth, number> = { offline: 0, online: 0, slow: 0 };
	let guilds = 0;
	let members = 0;
	let pingSum = 0;
	let pingCount = 0;
	let lastReportAt: number | null = null;

	for (const shard of shards) {
		counts[shardHealth(shard)]++;
		guilds += shard.guilds;
		members += shard.members;

		if (shard.online && shard.ping > 0) {
			pingSum += shard.ping;
			pingCount++;
		}

		if (shard.updatedAt) {
			lastReportAt = Math.max(lastReportAt ?? 0, Date.parse(shard.updatedAt));
		}
	}

	return { averagePing: pingCount ? Math.round(pingSum / pingCount) : null, counts, guilds, lastReportAt, members };
}

export interface ShardsSummary {
	/** Across the online shards that have measured one, or `null` when none has. */
	readonly averagePing: number | null;
	readonly counts: Readonly<Record<ShardHealth, number>>;
	/** Servers on the online shards. */
	readonly guilds: number;
	/** When a shard last reported, or `null` when none ever did. */
	readonly lastReportAt: number | null;
	/** Members on the online shards. */
	readonly members: number;
}
