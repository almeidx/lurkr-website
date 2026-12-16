import { createFileRoute } from "@tanstack/react-router";
import { Text } from "@/components/form/text.tsx";
import { Separator } from "@/components/separator.tsx";
import { pageHead } from "@/lib/head.ts";
import { prefetchSettled } from "@/lib/query-client.ts";
import { guildSettingsQueryOptions } from "@/modules/dashboard/api.ts";
import { DashboardPageSkeleton } from "@/modules/dashboard/dashboard-page-skeleton.tsx";
import { LimitedRoleSelector } from "@/modules/dashboard/limited-role-selector.tsx";
import { PreviewButton } from "@/modules/dashboard/messages/preview/preview-button.tsx";
import { MilestoneInterval } from "@/modules/dashboard/milestones/milestone-interval.tsx";
import { MilestoneMessage } from "@/modules/dashboard/milestones/milestone-message.tsx";
import { milestonesSchema, milestonesValues } from "@/modules/dashboard/milestones/schema.ts";
import { Section } from "@/modules/dashboard/section.tsx";
import { SettingsForm, useSettingsForm } from "@/modules/dashboard/settings-form.tsx";
import { SingleChannelSelector } from "@/modules/dashboard/single-channel-selector.tsx";
import { GuildError } from "@/modules/dashboard/unknown-guild.tsx";

const loadPreview = async () => import("@/modules/dashboard/milestones/milestone-message-preview.tsx");

export const Route = createFileRoute("/guilds/$guildId/milestones/")({
	component: Milestones,
	errorComponent: GuildError,
	head: () =>
		pageHead({
			description: "Configure Lurkr to automatically celebrate a milestone with you!",
			title: "Milestones Dashboard",
		}),
	loader: async ({ context, params }) =>
		prefetchSettled(context.queryClient, guildSettingsQueryOptions(params.guildId)),
	pendingComponent: DashboardPageSkeleton,
	ssr: "data-only",
});

function Milestones() {
	const { guildId } = Route.useParams();
	const settingsForm = useSettingsForm({ guildId, schema: milestonesSchema, values: milestonesValues });
	const { form, guild } = settingsForm;

	return (
		<SettingsForm
			description="Configure Lurkr to automatically celebrate a milestone with you!"
			settingId="storeMilestones"
			state={settingsForm}
			section="milestones"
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
					{(field) => <SingleChannelSelector channels={guild.channels} field={field} inputId="milestones-channel" />}
				</form.Field>

				<Separator />

				<form.Field name="milestonesInterval">{(field) => <MilestoneInterval field={field} />}</form.Field>

				<Separator />

				<form.Field name="milestonesMessage">
					{(field) => (
						<MilestoneMessage
							actions={
								<PreviewButton
									load={loadPreview}
									prefetch={(module, queryClient) =>
										module.prefetchMilestonePreview(queryClient, guild, form.state.values)
									}
								>
									{({ MilestoneMessagePreview }) => (
										<form.Subscribe selector={(state) => state.values}>
											{(values) => <MilestoneMessagePreview guild={guild} values={values} />}
										</form.Subscribe>
									)}
								</PreviewButton>
							}
							emojis={guild.emojis}
							field={field}
							roles={guild.roles}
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
						<LimitedRoleSelector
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
