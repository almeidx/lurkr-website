import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { DashboardPageSkeleton } from "@/components/dashboard/DashboardPageSkeleton.tsx";
import { Form } from "@/components/dashboard/Form.tsx";
import { Section } from "@/components/dashboard/Section.tsx";
import { SingleChannelSelector } from "@/components/dashboard/SingleChannelSelector.tsx";
import { Text } from "@/components/dashboard/Text.tsx";
import { pageHead } from "@/lib/head.ts";
import { prefetch } from "@/lib/query-client.ts";
import { guildSettingsQueryOptions, saveSettings } from "@/routes/guilds/$guildId/-settings.ts";
import { GuildError } from "@/routes/guilds/$guildId/-unknown-guild.tsx";
import { emojisSchema } from "./-schema.ts";

export const Route = createFileRoute("/guilds/$guildId/emojis/")({
	component: Emojis,
	errorComponent: GuildError,
	head: () =>
		pageHead({
			description: "Configure Lurkr to automatically update a list of all of your server emojis!",
			title: "Emojis Dashboard",
		}),
	loader: ({ context, params }) => prefetch(context.queryClient, guildSettingsQueryOptions(params.guildId)),
	pendingComponent: DashboardPageSkeleton,
});

function Emojis() {
	const { guildId } = Route.useParams();
	const { guild, settings } = useSuspenseQuery(guildSettingsQueryOptions(guildId)).data;

	return (
		<Form
			action={async (values) => saveSettings(guildId, emojisSchema, values)}
			defaultValue={settings.emojiList}
			description="Set up a list of all of your server emojis and forget about it as it updates itself!"
			settingId="emojiList"
			title="Emoji List"
		>
			<Section>
				<Text
					docsPath="/guides/automatically-controlled-emoji-list#setting-the-channel"
					tooltip="Select a channel where all emoji that have been uploaded to the server will be listed. The channel will automatically remove any other messages sent to it from other members, and it will automatically update the list when emojis are added, removed, or changed."
				>
					Set the channel where the emoji list will be posted…
				</Text>

				<SingleChannelSelector
					channels={guild.channels}
					defaultValue={settings.emojiListChannel}
					inputId="emoji-list-channel"
					settingId="emojiListChannel"
				/>
			</Section>
		</Form>
	);
}
