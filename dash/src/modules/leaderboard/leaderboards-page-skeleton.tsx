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
		<div className="mx-auto flex w-full max-w-7xl flex-col items-center gap-12 px-4 py-12 text-foreground">
			<PageHeader title="Leveling Leaderboard">
				View the leveling leaderboard of any Lurkr-enabled server including insights and information how best to level
				up!
			</PageHeader>

			<div className="flex w-full flex-col items-center">{children}</div>
		</div>
	);
}
