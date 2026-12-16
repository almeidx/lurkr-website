import { Text } from "@/components/form/text.tsx";
import { Separator } from "@/components/separator.tsx";
import { LimitedSelector } from "@/modules/dashboard/limited-selector.tsx";
import { MessageField } from "@/modules/dashboard/messages/message-field.tsx";
import { PreviewButton } from "@/modules/dashboard/messages/preview/preview-button.tsx";
import { DEFAULT_MILESTONES_MESSAGE, MAX_MILESTONES_MESSAGE_LENGTH } from "@/modules/dashboard/milestones/limits.ts";
import { MilestoneInterval } from "@/modules/dashboard/milestones/milestone-interval.tsx";
import { milestoneMessagePlaceholders } from "@/modules/dashboard/milestones/milestone-message-placeholders.ts";
import { milestonePreview } from "@/modules/dashboard/milestones/milestone-preview.ts";
import { ReachedMilestonesSection } from "@/modules/dashboard/milestones/reached-milestones-section.tsx";
import type { MilestonesSearch } from "@/modules/dashboard/milestones/reached-milestones.ts";
import { milestonesSchema, milestonesValues } from "@/modules/dashboard/milestones/schema.ts";
import { Section } from "@/modules/dashboard/section.tsx";
import { SettingsForm, useSettingsForm } from "@/modules/dashboard/settings-form.tsx";
import { SingleSelector } from "@/modules/dashboard/single-selector.tsx";

export function MilestonesPage({ guildId, search }: MilestonesPageProps) {
	const settingsForm = useSettingsForm({ guildId, schema: milestonesSchema, values: milestonesValues });
	const { form, guild } = settingsForm;

	return (
		<SettingsForm
			after={<ReachedMilestonesSection guildId={guildId} search={search} />}
			description="Configure Lurkr to automatically celebrate a milestone with you!"
			section="milestones"
			settingId="storeMilestones"
			state={settingsForm}
		>
			<Section
				docsPath="/guides/automatically-controlled-member-milestones"
				name="Member Milestones"
				tooltip="This system celebrates when your server has reached a certain number of members (including Bots)."
			>
				<Text
					docsPath="/guides/automatically-controlled-member-milestones#setting-the-milestones-channel"
					tooltip="Choose in which channel the celebratory message will be posted. For best results, choose an announcement channel."
				>
					Set the channel where milestone announcements will be posted…
				</Text>

				<form.Field name="milestonesChannel">
					{(field) => <SingleSelector channels={guild.channels} field={field} inputId="milestones-channel" />}
				</form.Field>

				<Separator />

				<form.Field name="milestonesInterval">{(field) => <MilestoneInterval field={field} />}</form.Field>

				<Separator />

				<form.Field name="milestonesMessage">
					{(field) => (
						<MessageField
							actions={<PreviewButton form={form} guild={guild} template={milestonePreview} />}
							defaultMessage={DEFAULT_MILESTONES_MESSAGE}
							docsHref="/docs/guides/automatically-controlled-member-milestones#conditional-variables"
							emojis={guild.emojis}
							field={field}
							hint={
								<>
									Wrap text in <code>{"{#milestone.1000}…{/milestone.1000}"}</code> to show it only at 1,000 members.
								</>
							}
							label="Set the milestone message to say something custom…"
							max={MAX_MILESTONES_MESSAGE_LENGTH}
							placeholder="e.g. {user} is the {milestone}th member!"
							placeholders={milestoneMessagePlaceholders}
							roles={guild.roles}
							sub={`Max. ${MAX_MILESTONES_MESSAGE_LENGTH} chars`}
						/>
					)}
				</form.Field>

				<Separator />

				<Text
					docsPath="/guides/automatically-controlled-member-milestones#setting-the-milestones-role"
					tooltip="Choose a role(s) that will be assigned to the member that triggers the milestone. This would be for example the 1000th member to join. They will receive all roles at once."
				>
					Set the milestone reward roles…
				</Text>

				<form.Field name="milestonesRoles">
					{(field) => (
						<LimitedSelector
							field={field}
							inputId="milestone-roles"
							label="Roles"
							limit="milestonesRoles"
							premium={guild.premium}
							roles={guild.roles}
							unit="roles"
						/>
					)}
				</form.Field>
			</Section>
		</SettingsForm>
	);
}

interface MilestonesPageProps {
	readonly guildId: string;
	/** The route's search params, as `milestonesSearchSchema` reads them. */
	readonly search: MilestonesSearch;
}
