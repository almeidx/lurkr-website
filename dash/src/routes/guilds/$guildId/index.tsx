import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/head.ts";
import { prefetch } from "@/lib/query-client.ts";
import { guildOverviewQueryOptions } from "@/modules/dashboard/overview/api.ts";
import { OverviewPageSkeleton } from "@/modules/dashboard/overview/overview-page-skeleton.tsx";
import { OverviewPage } from "@/modules/dashboard/overview/overview-page.tsx";
import { GuildError } from "@/modules/dashboard/unknown-guild.tsx";
import { currentUserQueryOptions } from "@/modules/session/api.ts";

export const Route = createFileRoute("/guilds/$guildId/")({
	component: Overview,
	errorComponent: GuildError,
	head: () => pageHead({ description: "Configure your server with Lurkr!", title: "Dashboard Overview" }),
	loader: ({ context, params }) => {
		prefetch(context.queryClient, currentUserQueryOptions());
		prefetch(context.queryClient, guildOverviewQueryOptions(params.guildId));
	},
	pendingComponent: OverviewPageSkeleton,
});

function Overview() {
	const { guildId } = Route.useParams();
	return <OverviewPage guildId={guildId} />;
}
