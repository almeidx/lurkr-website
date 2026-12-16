import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { cachedPublicGet } from "@/lib/public-cache.ts";
import type { Shard } from "@/modules/status/shard-status.ts";
import { Time } from "@/utils/time.ts";

const STATUS_MAX_AGE_SECONDS = 30;

const getStatus = createServerFn().handler(async () => {
	try {
		return await cachedPublicGet<{ shards: Shard[] }>("status", STATUS_MAX_AGE_SECONDS);
	} catch {
		return null;
	}
});

/**
 * The bot's shards, or `null` when the bot's API is unreachable. As fresh as the public cache keeps it, and asked again
 * for as long as the page is open and in view, which `StatusSummary` tells the reader ("Refreshes automatically.").
 */
export function statusQueryOptions() {
	return queryOptions({
		queryFn: async () => getStatus(),
		queryKey: ["status"] as const,
		refetchInterval: STATUS_MAX_AGE_SECONDS * Time.Seconds,
		staleTime: STATUS_MAX_AGE_SECONDS * Time.Seconds,
	});
}
