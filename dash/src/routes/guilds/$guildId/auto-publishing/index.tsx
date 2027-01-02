import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/head.ts";
import { prefetchSettled } from "@/lib/query-client.ts";
import { guildSettingsQueryOptions } from "@/modules/dashboard/api.ts";
import { AutoPublishingPageSkeleton } from "@/modules/dashboard/auto-publishing/auto-publishing-page-skeleton.tsx";
import { AutoPublishingPage } from "@/modules/dashboard/auto-publishing/auto-publishing-page.tsx";
import { GuildError } from "@/modules/dashboard/unknown-guild.tsx";

export const Route = createFileRoute("/guilds/$guildId/auto-publishing/")({
	component: AutoPublishing,
	errorComponent: GuildError,
	head: () =>
		pageHead({
			description: "Have Lurkr publish every message posted in your announcement channels",
			title: "Auto-Publishing Dashboard",
		}),
	loader: async ({ context, params }) =>
		prefetchSettled(context.queryClient, guildSettingsQueryOptions(params.guildId)),
	pendingComponent: AutoPublishingPageSkeleton,
	ssr: "data-only",
});

function AutoPublishing() {
	const { guildId } = Route.useParams();
	return <AutoPublishingPage guildId={guildId} />;
}
