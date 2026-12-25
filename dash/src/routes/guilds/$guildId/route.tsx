import { createFileRoute, isNotFound } from "@tanstack/react-router";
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
		const metadata = guildMetadataQueryOptions(params.guildId);
		// An unknown guild is a 404, and one that can't be read is this route's error. A dashboard that was open before
		// stays on screen when its guild can't be read again.
		await context.queryClient.query(metadata).catch((error: unknown) => {
			if (isNotFound(error) || !context.queryClient.getQueryData(metadata.queryKey)) {
				throw error;
			}
		});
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
