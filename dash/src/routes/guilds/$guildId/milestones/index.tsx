import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/head.ts";
import { prefetchSettled } from "@/lib/query-client.ts";
import { guildSettingsQueryOptions } from "@/modules/dashboard/api.ts";
import { MilestonesPageSkeleton } from "@/modules/dashboard/milestones/milestones-page-skeleton.tsx";
import { MilestonesPage } from "@/modules/dashboard/milestones/milestones-page.tsx";
import { GuildError } from "@/modules/dashboard/unknown-guild.tsx";

export const Route = createFileRoute("/guilds/$guildId/milestones/")({
	component: Milestones,
	errorComponent: GuildError,
	head: () =>
		pageHead({
			description: "Configure Lurkr to automatically celebrate a milestone with you!",
			title: "Milestones Dashboard",
		}),
	loader: async ({ context, params }) =>
		prefetchSettled(context.queryClient, guildSettingsQueryOptions(params.guildId)),
	pendingComponent: MilestonesPageSkeleton,
	ssr: "data-only",
});

function Milestones() {
	const { guildId } = Route.useParams();
	return <MilestonesPage guildId={guildId} />;
}
