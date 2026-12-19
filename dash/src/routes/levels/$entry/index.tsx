import { createFileRoute, redirect } from "@tanstack/react-router";
import { parse } from "valibot";
import { leaderboardQueryOptions, LeaderboardView } from "@/modules/leaderboard/api.ts";
import { LEADERBOARD_NOT_FOUND_HEAD } from "@/modules/leaderboard/head.ts";
import { LeaderboardPageSkeleton } from "@/modules/leaderboard/leaderboard-page-skeleton.tsx";
import { LeaderboardNotFound, LeaderboardPage } from "@/modules/leaderboard/leaderboard-page.tsx";
import { leaderboardSearch, leaderboardSearchSchema } from "@/modules/leaderboard/search.ts";

// oxlint-disable-next-line sort-keys -- each option's types are inferred from the ones before it
export const Route = createFileRoute("/levels/$entry/")({
	validateSearch: leaderboardSearchSchema,
	// Without `loaderDeps`, a page is not a match of its own: another page keeps this one on screen while it loads,
	// instead of the skeleton of a whole leaderboard. The loader still runs for it, for its head.
	shouldReload: true,
	// The redirect of a moved leaderboard, its 404 and its head depend on the data, so the loader waits for it
	loader: async ({ context, location, params }) => {
		const { page = 1 } = parse(leaderboardSearchSchema, location.search);
		const data = await context.queryClient.query(leaderboardQueryOptions(params.entry, page));

		if (data.view === LeaderboardView.Moved) {
			throw redirect({
				params: { entry: data.vanity },
				replace: true,
				search: leaderboardSearch(page),
				to: "/levels/$entry",
			});
		}

		return data.head;
	},
	head: ({ loaderData, match }) => loaderData ?? (match.status === "notFound" ? LEADERBOARD_NOT_FOUND_HEAD : {}),
	component: Leaderboard,
	notFoundComponent: LeaderboardNotFound,
	pendingComponent: LeaderboardPending,
});

function LeaderboardPending() {
	const { page = 1 } = Route.useSearch();

	return <LeaderboardPageSkeleton hasPodium={page === 1} />;
}

function Leaderboard() {
	const { entry } = Route.useParams();
	const { page = 1 } = Route.useSearch();

	return <LeaderboardPage entry={entry} page={page} />;
}
