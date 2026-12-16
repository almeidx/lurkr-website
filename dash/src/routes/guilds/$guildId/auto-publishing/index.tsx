import { createFileRoute } from "@tanstack/react-router";
import { Text } from "@/components/form/text.tsx";
import { pageHead } from "@/lib/head.ts";
import { prefetchSettled } from "@/lib/query-client.ts";
import { guildSettingsQueryOptions } from "@/modules/dashboard/api.ts";
import { AutomaticallyPublishChannels } from "@/modules/dashboard/auto-publishing/auto-publish-channels.tsx";
import { autoPublishingSchema, autoPublishingValues } from "@/modules/dashboard/auto-publishing/schema.ts";
import { DashboardPageSkeleton } from "@/modules/dashboard/dashboard-page-skeleton.tsx";
import { Section } from "@/modules/dashboard/section.tsx";
import { SettingsForm, useSettingsForm } from "@/modules/dashboard/settings-form.tsx";
import { GuildError } from "@/modules/dashboard/unknown-guild.tsx";

export const Route = createFileRoute("/guilds/$guildId/auto-publishing/")({
	component: AutoPublishing,
	errorComponent: GuildError,
	head: () =>
		pageHead({
			description: "Have Lurkr publish every message posted in your announcement channels",
			title: "Auto-Publishing Dashboard",
		}),
	loader: async ({ context, params }) =>
		prefetchSettled(context.queryClient, guildSettingsQueryOptions(params.guildId)),
	pendingComponent: DashboardPageSkeleton,
	ssr: "data-only",
});

function AutoPublishing() {
	const { guildId } = Route.useParams();
	const settingsForm = useSettingsForm({
		guildId,
		schema: autoPublishingSchema,
		values: autoPublishingValues,
	});
	const { form, guild } = settingsForm;

	return (
		<SettingsForm
			description="Have Lurkr publish every message posted in your announcement channels!"
			state={settingsForm}
			section="auto-publishing"
		>
			<Section>
				<Text
					docsPath="/guides/automatically-published-announcements"
					tooltip="Choose which announcement channels should have all of the messages posted to it automatically published."
				>
					Set announcement channels in which posts are auto-published…
				</Text>

				<form.Field name="autoPublishChannels">
					{(field) => <AutomaticallyPublishChannels channels={guild.channels} field={field} premium={guild.premium} />}
				</form.Field>
			</Section>
		</SettingsForm>
	);
}
