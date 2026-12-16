import { createFileRoute, notFound } from "@tanstack/react-router";
import { pageHead } from "@/lib/head.ts";
import { prefetch } from "@/lib/query-client.ts";
import { isLeaderboardEntry, monthlyProgressQueryOptions } from "@/modules/leaderboard/api.ts";
import { MyProgressPageSkeleton } from "@/modules/leaderboard/my-progress-page-skeleton.tsx";
import { MyProgressPage } from "@/modules/leaderboard/my-progress-page.tsx";
import { requireSignIn } from "@/modules/session/protected-routes.ts";

export const Route = createFileRoute("/levels/$entry/me/")({
	beforeLoad: async ({ location, matches, preload }): Promise<void> => requireSignIn({ location, matches, preload }),
	component: MyProgress,
	head: () => pageHead({ description: "View your leveling progress over time.", title: "Your Leveling Progress" }),
	loader: ({ context, params }) => {
		// The query is not waited for, so its 404 would come after the response's status: a malformed entry is a 404 here,
		// without asking the API
		if (!isLeaderboardEntry(params.entry)) {
			throw notFound();
		}

		prefetch(context.queryClient, monthlyProgressQueryOptions(params.entry));
	},
	pendingComponent: MyProgressPageSkeleton,
});

function MyProgress() {
	const { entry } = Route.useParams();

	return <MyProgressPage entry={entry} />;
}
