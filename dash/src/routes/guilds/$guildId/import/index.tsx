import { createFileRoute } from "@tanstack/react-router";
import { DashboardPage } from "@/components/dashboard/DashboardPage.tsx";
import { pageHead } from "@/lib/head.ts";
import { assertGuildId } from "@/routes/guilds/$guildId/-settings.ts";
import { GuildError } from "@/routes/guilds/$guildId/-unknown-guild.tsx";
import { ImportForm } from "./-01-leveling-import.tsx";
import { LurkrImportSection } from "./-05-lurkr-import-section.tsx";
import { getImportStatus } from "./-actions.ts";

export const Route = createFileRoute("/guilds/$guildId/import/")({
	component: ImportBots,
	errorComponent: GuildError,
	head: () =>
		pageHead({
			description: "Import your leveling data from another bot into Lurkr!",
			title: "Import Leveling Dashboard",
		}),
	loader: async ({ params }) => {
		assertGuildId(params.guildId);

		return getImportStatus({ data: params.guildId });
	},
});

function ImportBots() {
	const { guildId } = Route.useParams();
	const data = Route.useLoaderData();

	return (
		<DashboardPage title="Import Bots">
			<div className="mb-12 flex flex-col gap-4">
				<ImportForm data={data} guildId={guildId} />
				<LurkrImportSection guildId={guildId} />
			</div>
		</DashboardPage>
	);
}
