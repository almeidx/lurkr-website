import { createFileRoute } from "@tanstack/react-router";
import { Text } from "@/components/form/text.tsx";
import { pageHead } from "@/lib/head.ts";
import { prefetchSettled } from "@/lib/query-client.ts";
import { guildSettingsQueryOptions } from "@/modules/dashboard/api.ts";
import { DashboardPageSkeleton } from "@/modules/dashboard/dashboard-page-skeleton.tsx";
import { emojisSchema, emojisValues } from "@/modules/dashboard/emojis/schema.ts";
import { Section } from "@/modules/dashboard/section.tsx";
import { SettingsForm, useSettingsForm } from "@/modules/dashboard/settings-form.tsx";
import { SingleChannelSelector } from "@/modules/dashboard/single-channel-selector.tsx";
import { GuildError } from "@/modules/dashboard/unknown-guild.tsx";

export const Route = createFileRoute("/guilds/$guildId/emojis/")({
	component: Emojis,
	errorComponent: GuildError,
	head: () =>
		pageHead({
			description: "Configure Lurkr to automatically update a list of all of your server emojis!",
			title: "Emojis Dashboard",
		}),
	loader: async ({ context, params }) =>
		prefetchSettled(context.queryClient, guildSettingsQueryOptions(params.guildId)),
	pendingComponent: DashboardPageSkeleton,
	ssr: "data-only",
});

function Emojis() {
	const { guildId } = Route.useParams();
	const settingsForm = useSettingsForm({ guildId, schema: emojisSchema, values: emojisValues });
	const { form, guild } = settingsForm;

	return (
		<SettingsForm
			description="Set up a list of all of your server emojis and forget about it as it updates itself!"
			settingId="emojiList"
			state={settingsForm}
			section="emojis"
		>
			<Section>
				<Text
					docsPath="/guides/automatically-controlled-emoji-list#setting-the-channel"
					tooltip="Select a channel where all emoji that have been uploaded to the server will be listed. The channel will automatically remove any other messages sent to it from other members, and it will automatically update the list when emojis are added, removed, or changed."
				>
					Set the channel where the emoji list will be posted…
				</Text>

				<form.Field name="emojiListChannel">
					{(field) => <SingleChannelSelector channels={guild.channels} field={field} inputId="emoji-list-channel" />}
				</form.Field>
			</Section>
		</SettingsForm>
	);
}
