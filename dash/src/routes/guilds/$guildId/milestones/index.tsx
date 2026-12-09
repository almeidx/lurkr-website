import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";
import { DashboardPageSkeleton } from "@/components/dashboard/DashboardPageSkeleton.tsx";
import { SettingsForm, useSettingsForm } from "@/components/dashboard/Form.tsx";
import { LimitedRoleSelector } from "@/components/dashboard/LimitedRoleSelector.tsx";
import { PreviewButton } from "@/components/dashboard/message-preview/PreviewButton.tsx";
import { Section } from "@/components/dashboard/Section.tsx";
import { SingleChannelSelector } from "@/components/dashboard/SingleChannelSelector.tsx";
import { Text } from "@/components/dashboard/Text.tsx";
import { Separator } from "@/components/Separator.tsx";
import { pageHead } from "@/lib/head.ts";
import { prefetch } from "@/lib/query-client.ts";
import { guildSettingsQueryOptions } from "@/routes/guilds/$guildId/-settings.ts";
import { GuildError } from "@/routes/guilds/$guildId/-unknown-guild.tsx";
import { MilestoneInterval } from "./-02-milestone-interval.tsx";
import { MilestoneMessage } from "./-03-milestone-message.tsx";
import { milestonesSchema, milestonesValues } from "./-schema.ts";

const loadPreview = async () => import("./-04-milestone-message-preview.tsx");
const MilestoneMessagePreview = lazy(async () => ({ default: (await loadPreview()).MilestoneMessagePreview }));

export const Route = createFileRoute("/guilds/$guildId/milestones/")({
	component: Milestones,
	errorComponent: GuildError,
	head: () =>
		pageHead({
			description: "Configure Lurkr to automatically celebrate a milestone with you!",
			title: "Milestones Dashboard",
		}),
	loader: ({ context, params }) => prefetch(context.queryClient, guildSettingsQueryOptions(params.guildId)),
	pendingComponent: DashboardPageSkeleton,
});

function Milestones() {
	const { guildId } = Route.useParams();
	const { form, guild, lastSave } = useSettingsForm({ guildId, schema: milestonesSchema, values: milestonesValues });

	return (
		<SettingsForm
			description="Configure Lurkr to automatically celebrate a milestone with you!"
			settingId="storeMilestones"
			form={form}
			lastSave={lastSave}
			title="Milestones"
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
								<PreviewButton preload={loadPreview}>
									<form.Subscribe
										selector={(state) => [state.values.milestonesMessage, state.values.milestonesInterval] as const}
									>
										{([content, interval]) => (
											<MilestoneMessagePreview content={content} guild={guild} interval={interval} />
										)}
									</form.Subscribe>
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
