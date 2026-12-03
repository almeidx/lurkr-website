import { Typography } from "@heroui/react";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { isHTTPError } from "ky";
import { api } from "@/lib/api.ts";
import { pageHead } from "@/lib/head.ts";
import { requireSignIn } from "@/lib/protected-routes.ts";
import { isLeaderboardEntry } from "@/routes/levels/$entry/-leaderboard-entry.ts";
import { type GetMyMonthlyProgressResponse, MessageCounts } from "@/routes/levels/$entry/me/-message-counts.tsx";
import { Time } from "@/utils/time.ts";

const getMonthlyProgress = createServerFn()
	.validator((entry: string) => entry)
	.handler(async ({ data: entry }) => {
		if (!isLeaderboardEntry(entry)) {
			throw notFound();
		}

		try {
			return await api.get(`levels/${entry}/users/@me/monthly-progress`).json<GetMyMonthlyProgressResponse>();
		} catch (error) {
			if (isHTTPError(error) && error.response.status === 401) {
				return null;
			}

			throw error;
		}
	});

export const Route = createFileRoute("/levels/$entry/me/")({
	beforeLoad: async ({ location, preload }) => requireSignIn({ data: { location, preload } }),
	component: MyLevel,
	head: () => pageHead({ description: "View your leveling progress over time.", title: "Your Leveling Progress" }),
	loader: async ({ params }) => getMonthlyProgress({ data: params.entry }),
	staleTime: Time.Minutes,
});

function MyLevel() {
	const data = Route.useLoaderData();

	if (!data) {
		return <NotLoggedIn />;
	}

	return (
		<div className="mx-auto my-4 max-w-7xl space-y-6 px-4 text-foreground">
			<header className="space-y-2">
				<Typography render={({ children, ...domProps }) => <h1 {...domProps}>{children}</h1>} type="h3">
					Leveling Progress
				</Typography>
				<p className="text-sm text-muted">
					Below you can find your leveling progress in the [imagine a server name] server.
				</p>
			</header>

			<div className="mx-auto h-64 w-full">
				<p className="mb-2 text-sm text-muted">Number of messages that qualified for experience points each day.</p>

				<MessageCounts data={data} />
			</div>
		</div>
	);
}

function NotLoggedIn() {
	return (
		<div className="flex w-full flex-col gap-5 p-4 text-foreground">
			<p>You must be logged in to view your leveling progress.</p>
		</div>
	);
}
