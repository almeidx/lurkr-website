import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { cachedPublicGet } from "@/lib/public-cache.ts";
import type { Snowflake } from "@/utils/snowflake.ts";
import { Time } from "@/utils/time.ts";

const FALLBACK_STATS: StatsResponse = {
	guildCount: 31_000,
	memberCount: 14_000_000,
	messageCount: 580_000_000,
	uptime: 99.9,
};

const getHomepage = createServerFn().handler(async () => {
	const [stats, featured] = await Promise.allSettled([
		cachedPublicGet<StatsResponse>("stats", 6 * 60 * 60),
		cachedPublicGet<FeaturedGuild[]>("guilds/featured", 60 * 60),
	]);

	return {
		featured: featured.status === "fulfilled" ? featured.value : [],
		stats: stats.status === "fulfilled" ? stats.value : FALLBACK_STATS,
	};
});

/** The bot's numbers and the featured servers, from the public cache, with fallbacks for when it fails. */
export function homepageQueryOptions() {
	return queryOptions({
		queryFn: async () => getHomepage(),
		queryKey: ["homepage"] as const,
		staleTime: Time.Hours,
	});
}

export interface FeaturedGuild {
	id: Snowflake;
	name: string;
	icon: string | null;
	memberCount: number;
	verified: boolean;
	partner: boolean;
}

interface StatsResponse {
	guildCount: number;
	memberCount: number;
	messageCount: number;
	uptime: number;
}
