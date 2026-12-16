import { useSuspenseQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { ErrorState } from "@/components/error-state.tsx";
import { type GuildLink, GuildSearchList, GuildSearchListSkeleton } from "@/components/guild-search-list.tsx";
import { BOT_INVITE } from "@/lib/shared-links.ts";
import { Greeting } from "@/modules/dashboard/greeting.tsx";
import type { User, UserGuild } from "@/modules/session/api-types.ts";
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

export function GuildListPageSkeleton() {
	return (
		<GuildListFrame>
			<GuildSearchListSkeleton />
		</GuildListFrame>
	);
}

function GuildListFrame({ children, user }: { readonly children: ReactNode; readonly user?: User | undefined }) {
	return (
		<div className="flex flex-col items-center gap-2 py-4 text-foreground">
			<header className="mt-3 flex gap-8 px-4 md:px-0">
				<Greeting avatarSize={112} heading="h1" user={user}>
					<p className="text-base text-muted">
						Which server would like to configure today? Below you can find a list of all of your servers you are able to
						configure!
					</p>

					<p className="text-base text-muted">
						Either invite Lurkr to one of them, or select a server with Lurkr already in it!
					</p>
				</Greeting>
			</header>

			{children}
		</div>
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
