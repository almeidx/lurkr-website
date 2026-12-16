import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/head.ts";
import { prefetch } from "@/lib/query-client.ts";
import { levelingGuildsQueryOptions } from "@/modules/leaderboard/api.ts";
import { LeaderboardsPageSkeleton } from "@/modules/leaderboard/leaderboards-page-skeleton.tsx";
import { LeaderboardsPage } from "@/modules/leaderboard/leaderboards-page.tsx";

export const Route = createFileRoute("/levels/")({
	component: LeaderboardsPage,
	head: () =>
		pageHead({ description: "View the leveling leaderboard of any Lurkr-enabled server!", title: "Leaderboards" }),
	loader: ({ context }) => prefetch(context.queryClient, levelingGuildsQueryOptions()),
	pendingComponent: LeaderboardsPageSkeleton,
});
