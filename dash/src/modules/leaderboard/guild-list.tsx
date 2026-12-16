import { type GuildLink, GuildSearchList } from "@/components/guild-search-list.tsx";
import { isLeaderboardEntry } from "@/modules/leaderboard/leaderboard-entry.ts";
import type { Snowflake } from "@/utils/discord-cdn.ts";

export function LeaderboardGuildList({ guilds }: { readonly guilds: LeaderboardGuild[] }) {
	return (
		<GuildSearchList
			direct={{
				label: "id or vanity",
				link: (term) => (isLeaderboardEntry(term) ? leaderboardLink(term) : undefined),
			}}
			guilds={guilds}
			link={(guild) => leaderboardLink(guild.vanity ?? guild.id)}
		/>
	);
}

function leaderboardLink(entry: string): GuildLink {
	return { invite: false, to: { params: { entry }, to: "/levels/$entry" } };
}

export interface LeaderboardGuild {
	icon: string | null;
	id: Snowflake;
	name: string;
	vanity: string | null;
}
