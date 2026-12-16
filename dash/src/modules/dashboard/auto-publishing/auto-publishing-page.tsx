import { Text } from "@/components/form/text.tsx";
import { autoPublishingSchema, autoPublishingValues } from "@/modules/dashboard/auto-publishing/schema.ts";
import { LimitedSelector } from "@/modules/dashboard/limited-selector.tsx";
import { Section } from "@/modules/dashboard/section.tsx";
import { SettingsForm, useSettingsForm } from "@/modules/dashboard/settings-form.tsx";
import { ChannelType } from "@/utils/discord.ts";

export function AutoPublishingPage({ guildId }: { readonly guildId: string }) {
	const settingsForm = useSettingsForm({
		guildId,
		schema: autoPublishingSchema,
		values: autoPublishingValues,
	});
	const { form, guild } = settingsForm;
	// Categories are kept for the picker to group the channels under them
	const announcementChannels = guild.channels.filter(
		(channel) => channel.type === ChannelType.GuildAnnouncement || channel.type === ChannelType.GuildCategory,
	);

	return (
		<SettingsForm
			description="Have Lurkr publish every message posted in your announcement channels!"
			section="auto-publishing"
			state={settingsForm}
		>
			<Section>
				<Text
					docsPath="/guides/automatically-published-announcements"
					tooltip="Choose which announcement channels should have all of the messages posted to it automatically published."
				>
					Set announcement channels in which posts are auto-published…
				</Text>

				<form.Field name="autoPublishChannels">
					{(field) => (
						<LimitedSelector
							channels={announcementChannels}
							field={field}
							inputId="automatically-publish-announcement-channels"
							label="Channel"
							limit="autoPublishChannels"
							premium={guild.premium}
						/>
					)}
				</form.Field>
			</Section>
		</SettingsForm>
	);
}
