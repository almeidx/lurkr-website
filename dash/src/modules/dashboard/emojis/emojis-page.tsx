import { Text } from "@/components/form/text.tsx";
import { emojisSchema, emojisValues } from "@/modules/dashboard/emojis/schema.ts";
import { Section } from "@/modules/dashboard/section.tsx";
import { SettingsForm, useSettingsForm } from "@/modules/dashboard/settings-form.tsx";
import { SingleSelector } from "@/modules/dashboard/single-selector.tsx";

export function EmojisPage({ guildId }: { readonly guildId: string }) {
	const settingsForm = useSettingsForm({ guildId, schema: emojisSchema, values: emojisValues });
	const { form, guild } = settingsForm;

	return (
		<SettingsForm
			description="Set up a list of all of your server emojis and forget about it as it updates itself!"
			section="emojis"
			settingId="emojiList"
			state={settingsForm}
		>
			<Section>
				<Text
					docsPath="/guides/automatically-controlled-emoji-list#setting-the-channel"
					tooltip="Select a channel where all emoji that have been uploaded to the server will be listed. The channel will automatically remove any other messages sent to it from other members, and it will automatically update the list when emojis are added, removed, or changed."
				>
					Set the channel where the emoji list will be posted…
				</Text>

				<form.Field name="emojiListChannel">
					{(field) => <SingleSelector channels={guild.channels} field={field} inputId="emoji-list-channel" />}
				</form.Field>
			</Section>
		</SettingsForm>
	);
}
