import { Skeleton } from "@heroui/react";
import { typographyVariants } from "@heroui/styles";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { pageHead } from "@/lib/head.ts";
import { prefetch } from "@/lib/query-client.ts";
import { monthlyProgressQueryOptions } from "@/modules/leaderboard/api.ts";
import { isLeaderboardEntry } from "@/modules/leaderboard/leaderboard-entry.ts";
import { MessageCounts } from "@/modules/leaderboard/message-counts.tsx";
import { requireSignIn } from "@/modules/session/protected-routes.ts";

export const Route = createFileRoute("/levels/$entry/me/")({
	beforeLoad: async ({ location, matches, preload }): Promise<void> => requireSignIn({ location, matches, preload }),
	component: MyLevel,
	head: () => pageHead({ description: "View your leveling progress over time.", title: "Your Leveling Progress" }),
	loader: ({ context, params }) => {
		// A malformed entry is a 404 without asking the API
		if (!isLeaderboardEntry(params.entry)) {
			throw notFound();
		}

		prefetch(context.queryClient, monthlyProgressQueryOptions(params.entry));
	},
	pendingComponent: MyLevelPending,
});

function MyLevel() {
	const { entry } = Route.useParams();
	const { data } = useSuspenseQuery(monthlyProgressQueryOptions(entry));

	if (!data) {
		return <NotLoggedIn />;
	}

	return (
		<MyLevelPage>
			<MessageCounts data={data} />
		</MyLevelPage>
	);
}

function MyLevelPending() {
	return (
		<MyLevelPage>
			<Skeleton className="size-full max-h-96 rounded-2xl" />
		</MyLevelPage>
	);
}

function MyLevelPage({ children }: { readonly children: ReactNode }) {
	return (
		<div className="mx-auto my-4 max-w-7xl space-y-6 px-4 text-foreground">
			<header className="space-y-2">
				<h1 className={typographyVariants({ type: "h3" }).base()}>Leveling Progress</h1>
				<p className="text-sm text-muted">
					Below you can find your leveling progress in the [imagine a server name] server.
				</p>
			</header>

			<div className="mx-auto h-64 w-full">
				<p className="mb-2 text-sm text-muted">Number of messages that qualified for experience points each day.</p>

				{children}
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
