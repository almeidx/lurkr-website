import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/head.ts";
import { prefetch } from "@/lib/query-client.ts";
import { DashboardPageSkeleton } from "@/modules/dashboard/dashboard-page-skeleton.tsx";
import { DashboardPage } from "@/modules/dashboard/dashboard-page.tsx";
import { importStatusQueryOptions } from "@/modules/dashboard/import/api.ts";
import { ImportForm } from "@/modules/dashboard/import/leveling-import.tsx";
import { LurkrImportSection } from "@/modules/dashboard/import/lurkr-import-section.tsx";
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

	return (
		<DashboardPage title="Import Bots">
			<div className="mb-12 flex flex-col gap-4">
				<ImportForm guildId={guildId} />
				<LurkrImportSection guildId={guildId} />
			</div>
		</DashboardPage>
	);
}
