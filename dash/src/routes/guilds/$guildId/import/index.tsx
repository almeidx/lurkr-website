import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/head.ts";
import { prefetch } from "@/lib/query-client.ts";
import { DashboardPageSkeleton } from "@/modules/dashboard/dashboard-page-skeleton.tsx";
import { importStatusQueryOptions } from "@/modules/dashboard/import/api.ts";
import { ImportPage } from "@/modules/dashboard/import/import-page.tsx";
import { GuildError } from "@/modules/dashboard/unknown-guild.tsx";

export const Route = createFileRoute("/guilds/$guildId/import/")({
	component: ImportBots,
	errorComponent: GuildError,
	head: () =>
		pageHead({
			description: "Import your leveling data from another bot into Lurkr!",
			title: "Import Leveling Dashboard",
		}),
	loader: ({ context, params }) => prefetch(context.queryClient, importStatusQueryOptions(params.guildId)),
	pendingComponent: DashboardPageSkeleton,
});

function ImportBots() {
	const { guildId } = Route.useParams();
	return <ImportPage guildId={guildId} />;
}
