import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Text } from "@/components/form/text.tsx";
import { Separator } from "@/components/separator.tsx";
import { pageHead } from "@/lib/head.ts";
import { prefetch } from "@/lib/query-client.ts";
import { guildSettingsQueryOptions } from "@/modules/dashboard/api.ts";
import { levelingExportQueryOptions } from "@/modules/dashboard/danger/api.ts";
import { DownloadLevelingData } from "@/modules/dashboard/danger/download-leveling-data.tsx";
import { ResetGuildData } from "@/modules/dashboard/danger/reset-guild-data.tsx";
import { DashboardPageSkeleton } from "@/modules/dashboard/dashboard-page-skeleton.tsx";
import { DashboardPage } from "@/modules/dashboard/dashboard-page.tsx";
import { Section } from "@/modules/dashboard/section.tsx";
import { GuildError } from "@/modules/dashboard/unknown-guild.tsx";

export const Route = createFileRoute("/guilds/$guildId/danger/")({
	component: DangerZone,
	errorComponent: GuildError,
	head: () =>
		pageHead({ description: "Dangerous actions regarding your server configuration", title: "Danger Dashboard" }),
	loader: ({ context, params }) => {
		prefetch(context.queryClient, guildSettingsQueryOptions(params.guildId));
		prefetch(context.queryClient, levelingExportQueryOptions(params.guildId));
	},
	pendingComponent: DashboardPageSkeleton,
});

function DangerZone() {
	const { guildId } = Route.useParams();
	const { data: guildSettings } = useSuspenseQuery(guildSettingsQueryOptions(guildId));
	const { data: levelingExport } = useSuspenseQuery(levelingExportQueryOptions(guildId));

	return (
		<DashboardPage
			description="Dangerous actions that can have irreversible consequences. Please be careful when using these options."
			title="Danger Zone"
		>
			<div className="mb-12 flex flex-col gap-4">
				<Section>
					<Text
						docsPath="/guides/exporting-leveling-leaderboard"
						tooltip="Exports your entire leaderboard into a JSON file you can use for data analysis or to import your leaderboard into a different bot. This does not delete your leaderboard."
					>
						Download the leveling database for your server…
					</Text>

					<DownloadLevelingData
						guildId={guildId}
						levelingExport={levelingExport}
						levelingSystemEnabled={guildSettings.settings.levels}
					/>

					<Separator />

					<Text
						docsPath="/config-commands/config/delete-all"
						tooltip="This button resets your entire Lurkr configuration to default settings. This includes your leaderboard/leveling database."
					>
						Reset all settings, leveling database, member counts, and milestones for your server…
					</Text>

					<p className="text-sm text-danger-soft-foreground">
						CAUTION: This action is irreversible! Please make sure you want to do this before proceeding.
					</p>

					<ResetGuildData guildId={guildId} />
				</Section>
			</div>
		</DashboardPage>
	);
}
