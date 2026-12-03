import { Typography } from "@heroui/react";
import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { isHTTPError } from "ky";
import { SignInButton } from "@/components/navigation/sign-in.tsx";
import { api } from "@/lib/api.ts";
import { pageHead } from "@/lib/head.ts";
import { Time } from "@/utils/time.ts";
import { type LeaderboardGuild, LeaderboardGuildList } from "./-guild-list.tsx";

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

export const Route = createFileRoute("/levels/")({
	component: Levels,
	head: () =>
		pageHead({ description: "View the leveling leaderboard of any Lurkr-enabled server!", title: "Leaderboards" }),
	loader: async () => getLevelingGuilds(),
	staleTime: Time.Minutes,
});

function Levels() {
	const guilds = Route.useLoaderData();

	return (
		<div className="flex flex-col items-center gap-2 py-4 text-foreground">
			<header className="mt-3 flex gap-8">
				<div className="flex flex-col items-center">
					<Typography
						className="mb-4"
						render={({ children, ...domProps }) => <h1 {...domProps}>{children}</h1>}
						type="h3"
					>
						Leveling Leaderboard
					</Typography>

					<p className="max-w-xl px-2 text-center text-base text-muted">
						View the leveling leaderboard of any Lurkr-enabled server including insights and information how best to
						level up!
					</p>
				</div>
			</header>

			<LeaderboardGuildList guilds={guilds ?? []} />

			{guilds ? null : (
				<div className="mt-6 flex flex-col items-center gap-2 text-center text-base text-muted">
					If you wish to see the servers you have access to, please login.
					<SignInButton />
				</div>
			)}
		</div>
	);
}
