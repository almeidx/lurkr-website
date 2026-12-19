import type { ReactNode } from "react";
import { GuildSearchListSkeleton } from "@/components/guild-search-list-skeleton.tsx";
import { PageHeader } from "@/components/page-header.tsx";

export function LeaderboardsPageSkeleton() {
	return (
		<LeaderboardsFrame>
			<GuildSearchListSkeleton />
		</LeaderboardsFrame>
	);
}

export function LeaderboardsFrame({ children }: { readonly children: ReactNode }) {
	return (
		<main id="content" className="container mx-auto flex flex-col gap-8 px-4 py-12 text-foreground">
			<PageHeader title="Leaderboards">
				View the leveling leaderboard of any Lurkr-enabled server including insights and information how best to level
				up!
			</PageHeader>

			{children}
		</main>
	);
}
