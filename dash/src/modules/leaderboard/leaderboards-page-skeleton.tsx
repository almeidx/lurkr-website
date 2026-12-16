import { typographyVariants } from "@heroui/styles";
import type { ReactNode } from "react";
import { GuildSearchListSkeleton } from "@/components/guild-search-list-skeleton.tsx";

export function LeaderboardsPageSkeleton() {
	return (
		<LeaderboardsFrame>
			<GuildSearchListSkeleton />
		</LeaderboardsFrame>
	);
}

export function LeaderboardsFrame({ children }: { readonly children: ReactNode }) {
	return (
		<div className="flex flex-col items-center gap-2 py-4 text-foreground">
			<header className="mt-3 flex gap-8">
				<div className="flex flex-col items-center">
					<h1 className={typographyVariants({ type: "h3" }).base({ className: "mb-4" })}>Leveling Leaderboard</h1>

					<p className="max-w-xl px-2 text-center text-base text-muted">
						View the leveling leaderboard of any Lurkr-enabled server including insights and information how best to
						level up!
					</p>
				</div>
			</header>

			{children}
		</div>
	);
}
