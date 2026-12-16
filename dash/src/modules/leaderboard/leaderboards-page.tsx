import { typographyVariants } from "@heroui/styles";
import { useSuspenseQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { type GuildLink, GuildSearchList, GuildSearchListSkeleton } from "@/components/guild-search-list.tsx";
import { isLeaderboardEntry, levelingGuildsQueryOptions } from "@/modules/leaderboard/api.ts";
import { SignInButton } from "@/modules/session/sign-in-button.tsx";

export function LeaderboardsPage() {
	const { data: guilds } = useSuspenseQuery(levelingGuildsQueryOptions());

	return (
		<LeaderboardsLayout>
			<GuildSearchList
				direct={{
					label: "id or vanity",
					link: (term) => (isLeaderboardEntry(term) ? leaderboardLink(term) : undefined),
				}}
				guilds={guilds ?? []}
				link={(guild) => leaderboardLink(guild.vanity ?? guild.id)}
			/>

			{guilds ? null : (
				<div className="mt-6 flex flex-col items-center gap-2 text-center text-base text-muted">
					If you wish to see the servers you have access to, please login.
					<SignInButton />
				</div>
			)}
		</LeaderboardsLayout>
	);
}

export function LeaderboardsPageSkeleton() {
	return (
		<LeaderboardsLayout>
			<GuildSearchListSkeleton />
		</LeaderboardsLayout>
	);
}

function leaderboardLink(entry: string): GuildLink {
	return { invite: false, to: { params: { entry }, to: "/levels/$entry" } };
}

function LeaderboardsLayout({ children }: { readonly children: ReactNode }) {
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
