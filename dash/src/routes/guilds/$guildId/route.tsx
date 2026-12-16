import { createFileRoute } from "@tanstack/react-router";
import { prefetch } from "@/lib/query-client.ts";
import { guildMetadataQueryOptions } from "@/modules/dashboard/api.ts";
import { DashboardLayoutSkeleton } from "@/modules/dashboard/dashboard-layout-skeleton.tsx";
import { DashboardLayout } from "@/modules/dashboard/dashboard-layout.tsx";
import { GuildError, UnknownGuildOrMissingAccess } from "@/modules/dashboard/unknown-guild.tsx";
import { userGuildsQueryOptions } from "@/modules/session/api.ts";

export const Route = createFileRoute("/guilds/$guildId")({
	component: Dashboard,
	errorComponent: GuildError,
	loader: async ({ context, params }) => {
		// Only the server picker lists the user's servers: the page doesn't wait for Discord to.
		prefetch(context.queryClient, userGuildsQueryOptions());
		// An unknown guild is a 404.
		await context.queryClient.query(guildMetadataQueryOptions(params.guildId));
	},
	notFoundComponent: UnknownGuildOrMissingAccess,
	pendingComponent: DashboardPending,
	// The settings forms start from the guild they were opened for: another guild's page is a new one
	remountDeps: ({ params }) => params.guildId,
});

function Dashboard() {
	const { guildId } = Route.useParams();
	return <DashboardLayout guildId={guildId} />;
}

function DashboardPending() {
	const { guildId } = Route.useParams();
	return <DashboardLayoutSkeleton guildId={guildId} />;
}
