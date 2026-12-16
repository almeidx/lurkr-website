import { createFileRoute } from "@tanstack/react-router";
import { DashboardPageSkeleton } from "@/components/dashboard/DashboardPageSkeleton.tsx";
import { SettingsForm, useSettingsForm } from "@/components/dashboard/Form.tsx";
import { Section } from "@/components/dashboard/Section.tsx";
import { Text } from "@/components/dashboard/Text.tsx";
import { pageHead } from "@/lib/head.ts";
import { prefetchSettled } from "@/lib/query-client.ts";
import { guildSettingsQueryOptions } from "@/routes/guilds/$guildId/-settings.ts";
import { GuildError } from "@/routes/guilds/$guildId/-unknown-guild.tsx";
import { AutomaticallyPublishChannels } from "./-01-automatically-publish-channels.tsx";
import { autoPublishingSchema, autoPublishingValues } from "./-schema.ts";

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
	const { form, guild, lastSave } = useSettingsForm({
		guildId,
		schema: autoPublishingSchema,
		values: autoPublishingValues,
	});

	return (
		<SettingsForm
			description="Have Lurkr publish every message posted in your announcement channels!"
			form={form}
			lastSave={lastSave}
			title="Auto-Publishing"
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
