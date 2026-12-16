import { typographyVariants } from "@heroui/styles";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { isHTTPError } from "ky";
import type { ReactNode } from "react";
import { GuildSearchListSkeleton } from "@/components/guild-search-list.tsx";
import { api } from "@/lib/api.ts";
import { pageHead } from "@/lib/head.ts";
import { prefetch } from "@/lib/query-client.ts";
import { queryKeys } from "@/lib/query-keys.ts";
import { type LeaderboardGuild, LeaderboardGuildList } from "@/modules/leaderboard/guild-list.tsx";
import { SignInButton } from "@/modules/session/sign-in-button.tsx";

const getLevelingGuilds = createServerFn().handler(async () => {
	try {
		return await api.get("users/@me/guilds/leveling-enabled").json<LeaderboardGuild[]>();
	} catch (error) {
		if (isHTTPError(error) && error.response.status === 401) {
			return null;
		}

		throw error;
	}
});

/** The servers with leveling on that the signed-in user is in, or `null` without a user. */
function levelingGuildsQueryOptions() {
	return queryOptions({
		queryFn: async () => getLevelingGuilds(),
		queryKey: queryKeys.userLevelingGuilds(),
	});
}

export const Route = createFileRoute("/levels/")({
	component: Levels,
	head: () =>
		pageHead({ description: "View the leveling leaderboard of any Lurkr-enabled server!", title: "Leaderboards" }),
	loader: ({ context }) => prefetch(context.queryClient, levelingGuildsQueryOptions()),
	pendingComponent: LevelsPending,
});

function Levels() {
	const { data: guilds } = useSuspenseQuery(levelingGuildsQueryOptions());

	return (
		<LevelsPage>
			<LeaderboardGuildList guilds={guilds ?? []} />

			{guilds ? null : (
				<div className="mt-6 flex flex-col items-center gap-2 text-center text-base text-muted">
					If you wish to see the servers you have access to, please login.
					<SignInButton />
				</div>
			)}
		</LevelsPage>
	);
}

function LevelsPending() {
	return (
		<LevelsPage>
			<GuildSearchListSkeleton />
		</LevelsPage>
	);
}

function LevelsPage({ children }: { readonly children: ReactNode }) {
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
