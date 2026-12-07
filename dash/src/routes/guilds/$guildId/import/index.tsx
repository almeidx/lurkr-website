import { createFileRoute } from "@tanstack/react-router";
import { DashboardPage } from "@/components/dashboard/DashboardPage.tsx";
import { DashboardPageSkeleton } from "@/components/dashboard/DashboardPageSkeleton.tsx";
import { pageHead } from "@/lib/head.ts";
import { prefetch } from "@/lib/query-client.ts";
import { GuildError } from "@/routes/guilds/$guildId/-unknown-guild.tsx";
import { ImportForm } from "./-01-leveling-import.tsx";
import { LurkrImportSection } from "./-05-lurkr-import-section.tsx";
import { importStatusQueryOptions } from "./-actions.ts";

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
