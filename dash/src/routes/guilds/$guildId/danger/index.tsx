import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/head.ts";
import { prefetch } from "@/lib/query-client.ts";
import { guildSettingsQueryOptions } from "@/modules/dashboard/api.ts";
import { levelingExportQueryOptions } from "@/modules/dashboard/danger/api.ts";
import { DangerPage } from "@/modules/dashboard/danger/danger-page.tsx";
import { DashboardPageSkeleton } from "@/modules/dashboard/dashboard-page-skeleton.tsx";
import { GuildError } from "@/modules/dashboard/unknown-guild.tsx";

export const Route = createFileRoute("/guilds/$guildId/danger/")({
	component: Danger,
	errorComponent: GuildError,
	head: () =>
		pageHead({ description: "Dangerous actions regarding your server configuration", title: "Danger Dashboard" }),
	loader: ({ context, params }) => {
		prefetch(context.queryClient, guildSettingsQueryOptions(params.guildId));
		prefetch(context.queryClient, levelingExportQueryOptions(params.guildId));
	},
	pendingComponent: DashboardPageSkeleton,
});

function Danger() {
	const { guildId } = Route.useParams();
	return <DangerPage guildId={guildId} />;
}
