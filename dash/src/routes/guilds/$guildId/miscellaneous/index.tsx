import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { DashboardPageSkeleton } from "@/components/dashboard/DashboardPageSkeleton.tsx";
import { Form } from "@/components/dashboard/Form.tsx";
import { Section } from "@/components/dashboard/Section.tsx";
import { Text } from "@/components/dashboard/Text.tsx";
import { Separator } from "@/components/Separator.tsx";
import { pageHead } from "@/lib/head.ts";
import { prefetch } from "@/lib/query-client.ts";
import { guildSettingsQueryOptions, saveSettings } from "@/routes/guilds/$guildId/-settings.ts";
import { GuildError } from "@/routes/guilds/$guildId/-unknown-guild.tsx";
import { StoreMemberCountData } from "./-01-store-member-count-data.tsx";
import { AutomaticallyPublishChannels } from "./-02-automatically-publish-channels.tsx";
import { miscellaneousSchema } from "./-schema.ts";

export const Route = createFileRoute("/guilds/$guildId/miscellaneous/")({
	component: Miscellaneous,
	errorComponent: GuildError,
	head: () => pageHead({ description: "Configure miscellaneous Lurkr settings", title: "Miscellaneous Dashboard" }),
	loader: ({ context, params }) => prefetch(context.queryClient, guildSettingsQueryOptions(params.guildId)),
	pendingComponent: DashboardPageSkeleton,
});

function Miscellaneous() {
	const { guildId } = Route.useParams();
	const { guild, settings } = useSuspenseQuery(guildSettingsQueryOptions(guildId)).data;

	return (
		<Form
			action={async (values) => saveSettings(guildId, miscellaneousSchema(guild.premium), values)}
			description="Configure miscellaneous settings that don't fit anywhere else."
			title="Miscellaneous"
		>
			<Section>
				<StoreMemberCountData defaultValue={settings.storeCounts} />

				<Separator />

				<Text
					docsPath="/guides/automatically-published-announcements"
					tooltip="Choose which announcement channels should have all of the messages posted to it automatically published."
				>
					Set announcement channels in which posts are auto-published…
				</Text>

				<AutomaticallyPublishChannels
					channels={guild.channels}
					defaultValues={settings.autoPublishChannels}
					premium={guild.premium}
				/>
			</Section>
		</Form>
	);
}
