import { Skeleton } from "@heroui/react";
import { typographyVariants } from "@heroui/styles";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import fallbackAvatarImg from "@/assets/fallback-avatar.webp";
import { ErrorState } from "@/components/error-state.tsx";
import { GuildSearchListSkeleton } from "@/components/guild-search-list.tsx";
import { ImageWithFallback } from "@/components/image-with-fallback.tsx";
import { pageHead } from "@/lib/head.ts";
import { prefetch } from "@/lib/query-client.ts";
import { greeting } from "@/lib/time-of-day.ts";
import { DashboardGuildList } from "@/modules/dashboard/guild-list.tsx";
import { currentUserQueryOptions, userGuildsQueryOptions } from "@/modules/session/queries.ts";
import { SignInButton } from "@/modules/session/sign-in-button.tsx";
import { userAvatar } from "@/utils/discord-cdn.ts";

export const Route = createFileRoute("/guilds/")({
	component: GuildList,
	head: () => pageHead({ description: "Configure your server with Lurkr!", title: "Dashboards" }),
	loader: ({ context }) => {
		prefetch(context.queryClient, currentUserQueryOptions());
		prefetch(context.queryClient, userGuildsQueryOptions());
	},
	pendingComponent: GuildListPending,
});

function GuildList() {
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
		<GuildListPage
			avatar={
				<ImageWithFallback
					alt="Your profile picture"
					className="hidden size-28 rounded-full md:block"
					fallback={fallbackAvatarImg}
					height={112}
					src={userAvatar(user.id, user.avatar)}
					width={112}
				/>
			}
			heading={
				// The server greets by the time where Cloudflare places the user, the browser by its own clock: the server's
				// greeting stays when the two disagree
				<h1 className={typographyVariants({ type: "h3" }).base({ className: "mb-4" })} suppressHydrationWarning>
					{greeting(user.globalName ?? user.username)}
				</h1>
			}
		>
			<DashboardGuildList guilds={guilds} />
		</GuildListPage>
	);
}

function GuildListPending() {
	return (
		<GuildListPage
			avatar={<Skeleton className="hidden size-28 shrink-0 rounded-full md:block" />}
			heading={<Skeleton className="mb-4 h-8 w-72 max-w-full rounded-lg" />}
		>
			<GuildSearchListSkeleton />
		</GuildListPage>
	);
}

function GuildListPage({ avatar, children, heading }: GuildListPageProps) {
	return (
		<div className="flex flex-col items-center gap-2 py-4 text-foreground">
			<header className="mt-3 flex gap-8 px-4 md:px-0">
				{avatar}

				<div>
					{heading}

					<p className="text-base text-muted">
						Which server would like to configure today? Below you can find a list of all of your servers you are able to
						configure!
					</p>

					<p className="text-base text-muted">
						Either invite Lurkr to one of them, or select a server with Lurkr already in it!
					</p>
				</div>
			</header>

			{children}
		</div>
	);
}

interface GuildListPageProps {
	readonly avatar: ReactNode;
	readonly children: ReactNode;
	readonly heading: ReactNode;
}
