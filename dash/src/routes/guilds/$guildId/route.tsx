import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Outlet } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { prefetch } from "@/lib/query-client.ts";
import { DashboardMenu, DashboardMenuSkeleton } from "@/modules/dashboard/dashboard-menu.tsx";
import { DashboardPageSkeleton } from "@/modules/dashboard/dashboard-page-skeleton.tsx";
import { guildMetadataQueryOptions } from "@/modules/dashboard/guild-metadata.ts";
import { GuildError, UnknownGuildOrMissingAccess } from "@/modules/dashboard/unknown-guild.tsx";
import { userGuildsQueryOptions } from "@/modules/session/queries.ts";

export const Route = createFileRoute("/guilds/$guildId")({
	component: DashboardLayout,
	errorComponent: GuildError,
	loader: async ({ context, params }) => {
		// Only the server picker lists the user's servers: the page doesn't wait for Discord to.
		prefetch(context.queryClient, userGuildsQueryOptions());
		// An unknown guild is a 404.
		await context.queryClient.query(guildMetadataQueryOptions(params.guildId));
	},
	notFoundComponent: UnknownGuildOrMissingAccess,
	pendingComponent: DashboardLayoutPending,
	// The settings forms start from the guild they were opened for: another guild's page is a new one
	remountDeps: ({ params }) => params.guildId,
});

function DashboardLayout() {
	const { guildId } = Route.useParams();
	const { data: guild } = useSuspenseQuery(guildMetadataQueryOptions(guildId));

	if (!guild) {
		return <UnknownGuildOrMissingAccess />;
	}

	return (
		<DashboardFrame menu={<DashboardMenu guild={guild} />}>
			<Outlet />
		</DashboardFrame>
	);
}

function DashboardLayoutPending() {
	const { guildId } = Route.useParams();

	return (
		<DashboardFrame menu={<DashboardMenuSkeleton guildId={guildId} />}>
			<DashboardPageSkeleton />
		</DashboardFrame>
	);
}

function DashboardFrame({ children, menu }: { readonly children: ReactNode; readonly menu: ReactNode }) {
	return (
		<div className="flex justify-center text-foreground">
			<div className="relative container mt-5 flex">
				<div className="hidden flex-col py-4 md:mr-4 md:flex md:border-r md:border-border">{menu}</div>

				{children}
			</div>
		</div>
	);
}
