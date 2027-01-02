import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/head.ts";
import { prefetchSettled } from "@/lib/query-client.ts";
import { guildSettingsQueryOptions } from "@/modules/dashboard/api.ts";
import { MultipliersPageSkeleton } from "@/modules/dashboard/multipliers/multipliers-page-skeleton.tsx";
import { MultipliersPage } from "@/modules/dashboard/multipliers/multipliers-page.tsx";
import { GuildError } from "@/modules/dashboard/unknown-guild.tsx";

export const Route = createFileRoute("/guilds/$guildId/multipliers/")({
	component: Multipliers,
	errorComponent: GuildError,
	head: () =>
		pageHead({
			description: "Configure how much experience each member gains in your server!",
			title: "Multipliers Dashboard",
		}),
	loader: async ({ context, params }) =>
		prefetchSettled(context.queryClient, guildSettingsQueryOptions(params.guildId)),
	pendingComponent: MultipliersPageSkeleton,
	ssr: "data-only",
});

function Multipliers() {
	const { guildId } = Route.useParams();
	return <MultipliersPage guildId={guildId} />;
}
