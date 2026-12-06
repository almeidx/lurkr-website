import { createFileRoute } from "@tanstack/react-router";
import { Form } from "@/components/dashboard/Form.tsx";
import { LimitedRoleSelector } from "@/components/dashboard/LimitedRoleSelector.tsx";
import { Section } from "@/components/dashboard/Section.tsx";
import { SingleChannelSelector } from "@/components/dashboard/SingleChannelSelector.tsx";
import { Text } from "@/components/dashboard/Text.tsx";
import { Separator } from "@/components/Separator.tsx";
import { pageHead } from "@/lib/head.ts";
import { getGuildSettings, saveSettings } from "@/routes/guilds/$guildId/-settings.ts";
import { GuildError } from "@/routes/guilds/$guildId/-unknown-guild.tsx";
import { MilestoneInterval } from "./-02-milestone-interval.tsx";
import { MilestoneMessage } from "./-03-milestone-message.tsx";
import { milestonesSchema } from "./-schema.ts";

export const Route = createFileRoute("/guilds/$guildId/milestones/")({
	component: Milestones,
	errorComponent: GuildError,
	head: () =>
		pageHead({
			description: "Configure Lurkr to automatically celebrate a milestone with you!",
			title: "Milestones Dashboard",
		}),
	loader: async ({ params }) => getGuildSettings({ data: params.guildId }),
});

function Milestones() {
	const { guildId } = Route.useParams();
	const { guild, settings } = Route.useLoaderData();

	return (
		<Form
			action={async (values) => saveSettings(guildId, milestonesSchema(guild.premium), values)}
			defaultValue={settings.storeMilestones}
			description="Configure Lurkr to automatically celebrate a milestone with you!"
			settingId="storeMilestones"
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

				<SingleChannelSelector
					channels={guild.channels}
					defaultValue={settings.milestonesChannel}
					inputId="milestones-channel"
					settingId="milestonesChannel"
				/>

				<Separator />

				<MilestoneInterval defaultValue={settings.milestonesInterval} />

				<Separator />

				<MilestoneMessage
					defaultValue={settings.milestonesMessage}
					guild={guild}
					interval={settings.milestonesInterval}
				/>

				<Separator />

				<Text
					docsPath="/guides/automatically-controlled-member-milestones#setting-the-milestones-role"
					tooltip="Choose a role(s) that will be assigned to the member that triggers the milestone. This would be for example the 1000th member to join. They will receive all roles at once."
				>
					Set the milestone reward roles…
				</Text>

				<LimitedRoleSelector
					defaultValues={settings.milestonesRoles}
					inputId="milestone-roles"
					label="Roles"
					limit="milestonesRoles"
					premium={guild.premium}
					roles={guild.roles}
					unit="roles"
				/>
			</Section>
		</Form>
	);
}
