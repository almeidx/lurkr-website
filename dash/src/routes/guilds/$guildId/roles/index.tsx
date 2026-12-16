import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/head.ts";
import { prefetchSettled } from "@/lib/query-client.ts";
import { guildSettingsQueryOptions } from "@/modules/dashboard/api.ts";
import { DashboardPageSkeleton } from "@/modules/dashboard/dashboard-page-skeleton.tsx";
import { RolesPage } from "@/modules/dashboard/roles/roles-page.tsx";
import { GuildError } from "@/modules/dashboard/unknown-guild.tsx";

export const Route = createFileRoute("/guilds/$guildId/roles/")({
	component: Roles,
	errorComponent: GuildError,
	head: () =>
		pageHead({
			description: "Automatically assign roles to users and avoid role mentions spam!",
			title: "Roles Dashboard",
		}),
	loader: async ({ context, params }) =>
		prefetchSettled(context.queryClient, guildSettingsQueryOptions(params.guildId)),
	pendingComponent: DashboardPageSkeleton,
	ssr: "data-only",
});

function Roles() {
	const { guildId } = Route.useParams();
	return <RolesPage guildId={guildId} />;
}
