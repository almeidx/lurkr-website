import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { cachedPublicGet } from "@/lib/public-cache.ts";
import type { FeaturedGuild, StatsResponse } from "@/modules/home/api-types.ts";
import { Time } from "@/utils/time.ts";

const STATS_MAX_AGE = 6 * Time.Hours;
const FEATURED_MAX_AGE = Time.Hours;

const FALLBACK_STATS: StatsResponse = {
	guildCount: 31_000,
	memberCount: 14_000_000,
	messageCount: 580_000_000,
	uptime: 99.9,
};

const getHomepage = createServerFn().handler(async () => {
	const [stats, featured] = await Promise.allSettled([
		cachedPublicGet<StatsResponse>("stats", STATS_MAX_AGE / Time.Seconds),
		cachedPublicGet<FeaturedGuild[]>("guilds/featured", FEATURED_MAX_AGE / Time.Seconds),
	]);

	return {
		featured: featured.status === "fulfilled" ? featured.value : [],
		stats: stats.status === "fulfilled" ? stats.value : FALLBACK_STATS,
	};
});

/**
 * The bot's numbers and the featured servers, from the public cache, with fallbacks for when it fails. One request for
 * both, as fresh as the public cache keeps the shorter-lived of the two.
 */
export function homepageQueryOptions() {
	return queryOptions({
		queryFn: async () => getHomepage(),
		queryKey: ["homepage"] as const,
		staleTime: Math.min(STATS_MAX_AGE, FEATURED_MAX_AGE),
	});
}
