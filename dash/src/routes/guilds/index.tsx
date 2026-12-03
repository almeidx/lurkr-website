import { Typography } from "@heroui/react";
import { createFileRoute } from "@tanstack/react-router";
import fallbackAvatarImg from "@/assets/fallback-avatar.webp";
import { ErrorState } from "@/components/error-state.tsx";
import { ImageWithFallback } from "@/components/ImageWithFallback.tsx";
import { SignInButton } from "@/components/navigation/sign-in.tsx";
import { getCurrentUser, getUserGuilds } from "@/lib/auth.ts";
import { pageHead } from "@/lib/head.ts";
import { DashboardGuildList } from "@/routes/guilds/-guild-list.tsx";
import { userAvatar } from "@/utils/discord-cdn.ts";
import { greeting } from "@/utils/time-of-day.ts";
import { Time } from "@/utils/time.ts";

export const Route = createFileRoute("/guilds/")({
	component: GuildList,
	head: () => pageHead({ description: "Configure your server with Lurkr!", title: "Dashboards" }),
	loader: async () => {
		const [user, guilds] = await Promise.all([getCurrentUser(), getUserGuilds()]);

		return { greeting: user && greeting(user.globalName ?? user.username), guilds, user };
	},
	staleTime: Time.Minutes,
});

function GuildList() {
	const { greeting, guilds, user } = Route.useLoaderData();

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
		<div className="flex flex-col items-center gap-2 py-4 text-foreground">
			<header className="mt-3 flex gap-8 px-4 md:px-0">
				<ImageWithFallback
					alt="Your profile picture"
					className="hidden size-28 rounded-full md:block"
					fallback={fallbackAvatarImg}
					height={112}
					src={userAvatar(user.id, user.avatar)}
					width={112}
				/>

				<div>
					<Typography
						className="mb-4"
						render={({ children, ...domProps }) => <h1 {...domProps}>{children}</h1>}
						type="h3"
					>
						{greeting}
					</Typography>

					<p className="text-base text-muted">
						Which server would like to configure today? Below you can find a list of all of your servers you are able to
						configure!
					</p>

					<p className="text-base text-muted">
						Either invite Lurkr to one of them, or select a server with Lurkr already in it!
					</p>
				</div>
			</header>

			<DashboardGuildList guilds={guilds} />
		</div>
	);
}
