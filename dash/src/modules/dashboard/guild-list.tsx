import { type GuildLink, GuildSearchList } from "@/components/guild-search-list.tsx";
import type { UserGuild } from "@/modules/session/api-types.ts";
import { BOT_INVITE } from "@/shared-links.ts";

export function DashboardGuildList({ guilds }: { readonly guilds: UserGuild[] }) {
	return <GuildSearchList guilds={guilds} link={dashboardLink} />;
}

function dashboardLink(guild: UserGuild): GuildLink {
	if (guild.botIn) {
		return { invite: false, to: { params: { guildId: guild.id }, to: "/guilds/$guildId" } };
	}

	const invite = new URL(BOT_INVITE);
	invite.searchParams.set("guild_id", guild.id);
	return { href: invite.href, invite: true };
}
