import { createFileRoute } from "@tanstack/react-router";
import { parse } from "valibot";
import { pageHead } from "@/lib/head.ts";
import { prefetch, prefetchSettled } from "@/lib/query-client.ts";
import { guildSettingsQueryOptions } from "@/modules/dashboard/api.ts";
import { guildMilestonesQueryOptions } from "@/modules/dashboard/milestones/api.ts";
import { MilestonesPageSkeleton } from "@/modules/dashboard/milestones/milestones-page-skeleton.tsx";
import { MilestonesPage } from "@/modules/dashboard/milestones/milestones-page.tsx";
import {
	milestonesRequest,
	milestonesSearchSchema,
	parseMilestoneSearch,
} from "@/modules/dashboard/milestones/reached-milestones.ts";
import { GuildError } from "@/modules/dashboard/unknown-guild.tsx";

export const Route = createFileRoute("/guilds/$guildId/milestones/")({
	component: Milestones,
	errorComponent: GuildError,
	head: () =>
		pageHead({
			description: "Configure Lurkr to automatically celebrate a milestone with you!",
			title: "Milestones Dashboard",
		}),
	// The list is not waited for: the settings form shows as soon as the settings arrive, and the list in its card once
	// it does. Without `loaderDeps`, another page of the list is not another page of the route, which keeps the form.
	loader: async ({ context, location, params }) => {
		const search = parse(milestonesSearchSchema, location.search);
		const filter = parseMilestoneSearch(search.q);
		if (filter.kind !== "invalid") {
			prefetch(context.queryClient, guildMilestonesQueryOptions(params.guildId, milestonesRequest(search, filter)));
		}

		await prefetchSettled(context.queryClient, guildSettingsQueryOptions(params.guildId));
	},
	pendingComponent: MilestonesPageSkeleton,
	ssr: "data-only",
	validateSearch: milestonesSearchSchema,
});

function Milestones() {
	const { guildId } = Route.useParams();
	return <MilestonesPage guildId={guildId} search={Route.useSearch()} />;
}
