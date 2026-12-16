import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/head.ts";
import { prefetchSettled } from "@/lib/query-client.ts";
import { guildMemberCountsQueryOptions } from "@/modules/dashboard/growth/api.ts";
import { GrowthPageSkeleton } from "@/modules/dashboard/growth/growth-page-skeleton.tsx";
import { GrowthPage } from "@/modules/dashboard/growth/growth-page.tsx";
import { growthSearchSchema } from "@/modules/dashboard/growth/growth.ts";
import { GuildError } from "@/modules/dashboard/unknown-guild.tsx";

export const Route = createFileRoute("/guilds/$guildId/growth/")({
	component: Growth,
	errorComponent: GuildError,
	head: () => pageHead({ description: "See how your server's member count changes over time", title: "Member Growth" }),
	loader: async ({ context, params }) =>
		prefetchSettled(context.queryClient, guildMemberCountsQueryOptions(params.guildId, 1)),
	pendingComponent: GrowthPageSkeleton,
	ssr: "data-only",
	validateSearch: growthSearchSchema,
});

function Growth() {
	const { guildId } = Route.useParams();
	return <GrowthPage guildId={guildId} search={Route.useSearch()} />;
}
