import { createFileRoute } from "@tanstack/react-router";
import { DashboardPageSkeleton } from "@/components/dashboard/DashboardPageSkeleton.tsx";
import { SettingsForm, useSettingsForm } from "@/components/dashboard/Form.tsx";
import { Section } from "@/components/dashboard/Section.tsx";
import { SingleChannelSelector } from "@/components/dashboard/SingleChannelSelector.tsx";
import { Text } from "@/components/dashboard/Text.tsx";
import { pageHead } from "@/lib/head.ts";
import { prefetchSettled } from "@/lib/query-client.ts";
import { guildSettingsQueryOptions } from "@/routes/guilds/$guildId/-settings.ts";
import { GuildError } from "@/routes/guilds/$guildId/-unknown-guild.tsx";
import { emojisSchema, emojisValues } from "./-schema.ts";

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
	// The browser renders the form: see "Loading a page" in .agents/rules/data-fetching.md
	ssr: "data-only",
});

function Emojis() {
	const { guildId } = Route.useParams();
	const { form, guild, lastSave } = useSettingsForm({ guildId, schema: emojisSchema, values: emojisValues });

	return (
		<SettingsForm
			description="Set up a list of all of your server emojis and forget about it as it updates itself!"
			settingId="emojiList"
			form={form}
			lastSave={lastSave}
			title="Emoji List"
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
