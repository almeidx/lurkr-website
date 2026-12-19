import { useSuspenseQuery } from "@tanstack/react-query";
import { type GuildLink, GuildSearchList } from "@/components/guild-search-list.tsx";
import { isLeaderboardEntry, levelingGuildsQueryOptions } from "@/modules/leaderboard/api.ts";
import { LeaderboardsFrame } from "@/modules/leaderboard/leaderboards-page-skeleton.tsx";
import { SignInButton } from "@/modules/session/sign-in-button.tsx";

export function LeaderboardsPage() {
	const { data: guilds } = useSuspenseQuery(levelingGuildsQueryOptions());

	return (
		<LeaderboardsFrame>
			<GuildSearchList
				direct={{
					label: "id or vanity",
					link: (term) => (isLeaderboardEntry(term) ? leaderboardLink(term) : undefined),
				}}
				guilds={guilds ?? []}
				link={(guild) => leaderboardLink(guild.vanity ?? guild.id)}
			/>

			{guilds ? null : (
				<div className="flex flex-col items-start gap-3 text-lg">
					<p>If you wish to see the servers you have access to, please login.</p>
					<SignInButton />
				</div>
			)}
		</LeaderboardsFrame>
	);
}

function leaderboardLink(entry: string): GuildLink {
	return { invite: false, to: { params: { entry }, to: "/levels/$entry" } };
}
