import { createFileRoute } from "@tanstack/react-router";
import { DashboardPageSkeleton } from "@/components/dashboard/DashboardPageSkeleton.tsx";
import { SettingsForm, useSettingsForm } from "@/components/dashboard/Form.tsx";
import { Section } from "@/components/dashboard/Section.tsx";
import { Text } from "@/components/dashboard/Text.tsx";
import { Separator } from "@/components/Separator.tsx";
import { pageHead } from "@/lib/head.ts";
import { prefetchSettled } from "@/lib/query-client.ts";
import { guildSettingsQueryOptions } from "@/routes/guilds/$guildId/-settings.ts";
import { GuildError } from "@/routes/guilds/$guildId/-unknown-guild.tsx";
import { StoreMemberCountData } from "./-01-store-member-count-data.tsx";
import { AutomaticallyPublishChannels } from "./-02-automatically-publish-channels.tsx";
import { miscellaneousSchema, miscellaneousValues } from "./-schema.ts";

export const Route = createFileRoute("/guilds/$guildId/miscellaneous/")({
	component: Miscellaneous,
	errorComponent: GuildError,
	head: () => pageHead({ description: "Configure miscellaneous Lurkr settings", title: "Miscellaneous Dashboard" }),
	loader: async ({ context, params }) =>
		prefetchSettled(context.queryClient, guildSettingsQueryOptions(params.guildId)),
	pendingComponent: DashboardPageSkeleton,
	// The browser renders the form: see "Loading a page" in .agents/rules/data-fetching.md
	ssr: "data-only",
});

function Miscellaneous() {
	const { guildId } = Route.useParams();
	const { form, guild, lastSave } = useSettingsForm({
		guildId,
		schema: miscellaneousSchema,
		values: miscellaneousValues,
	});

	return (
		<SettingsForm
			description="Configure miscellaneous settings that don't fit anywhere else."
			form={form}
			lastSave={lastSave}
			title="Miscellaneous"
		>
			<Section>
				<form.Field name="storeCounts">{(field) => <StoreMemberCountData field={field} />}</form.Field>

				<Separator />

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
