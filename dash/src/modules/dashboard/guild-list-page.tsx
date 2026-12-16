import { useSuspenseQuery } from "@tanstack/react-query";
import { ErrorState } from "@/components/error-state.tsx";
import { type GuildLink, GuildSearchList } from "@/components/guild-search-list.tsx";
import { BOT_INVITE } from "@/lib/shared-links.ts";
import { GuildListFrame } from "@/modules/dashboard/guild-list-page-skeleton.tsx";
import type { UserGuild } from "@/modules/session/api-types.ts";
import { currentUserQueryOptions, userGuildsQueryOptions } from "@/modules/session/api.ts";
import { SignInButton } from "@/modules/session/sign-in-button.tsx";

/** The servers the user can configure: each opens its dashboard, or invites Lurkr to it first. */
export function GuildListPage() {
	const { data: user } = useSuspenseQuery(currentUserQueryOptions());
	const { data: guilds } = useSuspenseQuery(userGuildsQueryOptions());

	if (!user || !guilds) {
		return (
			<ErrorState
				description="Connect with Discord to see all the servers you can configure Lurkr on."
				statusCode={401}
				title="Sign in to view your servers"
			>
				<SignInButton />
			</ErrorState>
		);
	}

	return (
		<GuildListFrame user={user}>
			<GuildSearchList guilds={guilds} link={dashboardLink} />
		</GuildListFrame>
	);
}

function dashboardLink(guild: UserGuild): GuildLink {
	if (guild.botIn) {
		return { invite: false, to: { params: { guildId: guild.id }, to: "/guilds/$guildId" } };
	}

	const invite = new URL(BOT_INVITE);
	invite.searchParams.set("guild_id", guild.id);
	return { href: invite.href, invite: true };
}
