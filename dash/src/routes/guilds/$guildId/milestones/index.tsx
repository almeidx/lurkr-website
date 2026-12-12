import { createFileRoute } from "@tanstack/react-router";
import { parse } from "valibot";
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
import { ReachedMilestones } from "./-05-reached-milestones.tsx";
import { guildMilestonesQueryOptions } from "./-actions.ts";
import { milestonesRequest, milestonesSearchSchema, parseMilestoneSearch } from "./-reached-milestones.ts";
import { milestonesSchema, milestonesValues } from "./-schema.ts";

const loadPreview = async () => import("./-04-milestone-message-preview.tsx");

export const Route = createFileRoute("/guilds/$guildId/milestones/")({
	component: Milestones,
	errorComponent: GuildError,
	head: () =>
		pageHead({
			description: "Configure Lurkr to automatically celebrate a milestone with you!",
			title: "Milestones Dashboard",
		}),
	// Neither query is waited for: the settings form shows as soon as the settings arrive, and the list in its card once
	// it does. Without `loaderDeps`, another page of the list is not another page of the route, which keeps the form.
	loader: ({ context, location, params }) => {
		prefetch(context.queryClient, guildSettingsQueryOptions(params.guildId));

		const search = parse(milestonesSearchSchema, location.search);
		const filter = parseMilestoneSearch(search.q);
		if (filter.kind !== "invalid") {
			prefetch(context.queryClient, guildMilestonesQueryOptions(params.guildId, milestonesRequest(search, filter)));
		}
	},
	pendingComponent: DashboardPageSkeleton,
	validateSearch: milestonesSearchSchema,
});

function Milestones() {
	const { guildId } = Route.useParams();
	const { form, guild, lastSave } = useSettingsForm({ guildId, schema: milestonesSchema, values: milestonesValues });

	return (
		<SettingsForm
			after={<ReachedMilestones guildId={guildId} />}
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
