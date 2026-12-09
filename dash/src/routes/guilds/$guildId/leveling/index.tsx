import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";
import { DashboardPageSkeleton } from "@/components/dashboard/DashboardPageSkeleton.tsx";
import { DocsBubble } from "@/components/dashboard/DocsBubble.tsx";
import { embedFromValues } from "@/components/dashboard/embed/embed-values.ts";
import { SettingsForm, useSettingsForm } from "@/components/dashboard/Form.tsx";
import { Label } from "@/components/dashboard/Label.tsx";
import { LimitedChannelSelector } from "@/components/dashboard/LimitedChannelSelector.tsx";
import { LimitedRoleSelector } from "@/components/dashboard/LimitedRoleSelector.tsx";
import { PreviewButton } from "@/components/dashboard/message-preview/PreviewButton.tsx";
import { Section } from "@/components/dashboard/Section.tsx";
import { Text } from "@/components/dashboard/Text.tsx";
import { Separator } from "@/components/Separator.tsx";
import { MAX_VANITY_LENGTH, MIN_VANITY_LENGTH } from "@/lib/guild-config.ts";
import { pageHead } from "@/lib/head.ts";
import { prefetch } from "@/lib/query-client.ts";
import { guildSettingsQueryOptions } from "@/routes/guilds/$guildId/-settings.ts";
import { GuildError } from "@/routes/guilds/$guildId/-unknown-guild.tsx";
import { LevelingChannelMode } from "./-01-leveling-channel-mode.tsx";
import { LevelingInThreads } from "./-03-leveling-in-threads.tsx";
import { XpGainInterval } from "./-04-xp-gain-interval.tsx";
import { XpPerMessageRange } from "./-05-xp-per-message-range.tsx";
import { XpFromCommands } from "./-06-xp-from-commands.tsx";
import { XpCurve } from "./-07-xp-curve.tsx";
import { DisallowedLevelingPrefixes } from "./-11-disallowed-leveling-prefixes.tsx";
import { TopLevelingRole } from "./-20-top-leveling-role.tsx";
import { LevelUpMessageChannel } from "./-30-level-up-message-channel.tsx";
import { LevelUpMessage } from "./-31-level-up-message.tsx";
import { LevelUpMessageEmbed } from "./-32-level-up-message-embed.tsx";
import {
	AnnounceLevels,
	AnnounceMinimumLevel,
	AnnounceMultipleOf,
	AnnounceOnlyXpRoles,
} from "./-33-level-up-message-conditions.tsx";
import { LevelingRoleRewards } from "./-40-leveling-role-rewards.tsx";
import { SyncRoleRewardsOnJoin } from "./-42-sync-role-rewards-on-join.tsx";
import { AutomaticallyResetLevels } from "./-50-automatically-reset-levels.tsx";
import { DefaultRankCardColor } from "./-60-default-rank-card-color.tsx";
import { LeaderboardVanity } from "./-70-leaderboard-vanity.tsx";
import { EditLeaderboardVisibility } from "./-71-leaderboard-visibility.tsx";
import { levelingSchema, levelingValues } from "./-schema.ts";

const loadPreview = async () => import("./-34-level-up-message-preview.tsx");
const LevelUpMessagePreview = lazy(async () => ({ default: (await loadPreview()).LevelUpMessagePreview }));

export const Route = createFileRoute("/guilds/$guildId/leveling/")({
	component: Leveling,
	errorComponent: GuildError,
	head: () =>
		pageHead({ description: "Configure your server's leveling system with Lurkr!", title: "Leveling Dashboard" }),
	loader: ({ context, params }) => prefetch(context.queryClient, guildSettingsQueryOptions(params.guildId)),
	pendingComponent: DashboardPageSkeleton,
});

function Leveling() {
	const { guildId } = Route.useParams();
	// The values depend on the guild being age-restricted, which is on the guild, not in the settings they're made from
	const { data: nsfw } = useSuspenseQuery({
		...guildSettingsQueryOptions(guildId),
		select: (data) => data.guild.nsfw,
	});
	const { form, guild, lastSave, settings } = useSettingsForm({
		guildId,
		schema: levelingSchema,
		values: (saved) => levelingValues(saved, nsfw),
	});

	// Beside the message and in the embed builder: each is a button with a dialog of its own
	const preview = (
		<PreviewButton preload={loadPreview}>
			<form.Subscribe
				selector={(state) =>
					[
						state.values.xpMessage,
						state.values.xpMessageEmbed,
						state.values.xpRoleRewards,
						state.values.xpCurve,
					] as const
				}
			>
				{([content, embed, roleRewards, xpCurve]) => (
					<LevelUpMessagePreview
						content={content}
						embed={embedFromValues(embed)}
						guild={guild}
						roleRewards={roleRewards}
						xpCurve={xpCurve}
					/>
				)}
			</form.Subscribe>
		</PreviewButton>
	);

	return (
		<SettingsForm
			description="Reward your member's activity with levels, role rewards and more!"
			form={form}
			lastSave={lastSave}
			settingId="levels"
			title="Leveling"
		>
			<Section
				docsPath="/guides/setting-up-server-leveling#adding-leveling-channels"
				name="Leveling Channels"
				tooltip="Choose in which channels your members can gain experience."
			>
				<form.Field name="xpChannelMode">{(field) => <LevelingChannelMode field={field} />}</form.Field>

				<form.Field name="xpChannels">
					{(field) => (
						<LimitedChannelSelector
							channels={guild.channels}
							field={field}
							inputId="leveling-channels"
							label="Channels"
							limit="xpChannels"
							premium={guild.premium}
						/>
					)}
				</form.Field>

				<Separator />

				<form.Field name="xpInThreads">{(field) => <LevelingInThreads field={field} />}</form.Field>
			</Section>

			<Section name="System Settings" tooltip="Configure how experience points are gained and calculated.">
				<form.Field name="xpGainInterval">{(field) => <XpGainInterval field={field} />}</form.Field>

				<form.Field name="xpPerMessageMin">
					{(minField) => (
						<form.Field name="xpPerMessageMax">
							{(maxField) => <XpPerMessageRange maxField={maxField} minField={minField} />}
						</form.Field>
					)}
				</form.Field>

				<Separator />

				<form.Field name="xpFromCommands">{(field) => <XpFromCommands field={field} />}</form.Field>
			</Section>

			<Section
				name="XP Curve"
				tooltip="Control how much XP is required to level up. This determines the difficulty curve for your server's leveling system."
			>
				<form.Field name="xpCurve">{(field) => <XpCurve field={field} />}</form.Field>
			</Section>

			<Section name="Leveling Blacklists">
				<Text
					docsPath="/guides/leveling-role-rewards#no-leveling-roles"
					tooltip="Choose if certain roles should not be able to gain any experience. This setting is not affected by role hierarchy."
				>
					Set roles that won't be able to gain any levels…
				</Text>

				<form.Field name="noXpRoles">
					{(field) => (
						<LimitedRoleSelector
							field={field}
							inputId="no-leveling-roles"
							label="Roles"
							limit="noXpRoles"
							premium={guild.premium}
							roles={guild.roles}
						/>
					)}
				</form.Field>

				<Separator />

				<Text
					docsPath="/guides/leveling-automation#ignored-bot-prefixes"
					tooltip="Choose if messages that start with a certain character should not be able to gain any experience. This is most useful if members use bot's text-commands in an experience-enabled channel frequently."
				>
					Set bot prefixes to be ignored if the message starts with them…
				</Text>

				<form.Field name="xpDisallowedPrefixes">
					{(field) => <DisallowedLevelingPrefixes field={field} premium={guild.premium} />}
				</form.Field>
			</Section>

			<Section
				docsPath="/guides/leveling-role-rewards#adding-the-daily-top-leveling-role"
				name="All-time Leaderboard Champion"
				tooltip="Choose a role to give to the member that is at rank #1 on the leaderboard. This role is given out daily at 0:00 UTC to members level 10 or above."
			>
				<Text>Award the member with the highest level in your server (updated daily)…</Text>

				<form.Field name="topXpRole">{(field) => <TopLevelingRole field={field} roles={guild.roles} />}</form.Field>

				<Separator />

				<Text>Set roles that won't be able to get the top leveling role…</Text>

				<form.Field name="noTopXpRoles">
					{(field) => (
						<LimitedRoleSelector
							field={field}
							inputId="no-top-leveling-roles"
							label="Roles"
							limit="noTopXpRoles"
							premium={guild.premium}
							roles={guild.roles}
						/>
					)}
				</form.Field>
			</Section>

			<Section
				docsPath="/guides/customize-level-up-messages"
				name="Level Up Message"
				tooltip="Choose where the congratulatory level up message is sent to, if at all."
			>
				<form.Field name="xpAnnounceChannelType">
					{(typeField) => (
						<form.Field name="xpAnnounceChannel">
							{(channelField) => (
								<LevelUpMessageChannel channelField={channelField} channels={guild.channels} typeField={typeField} />
							)}
						</form.Field>
					)}
				</form.Field>

				<form.Field name="xpMessage">
					{(field) => <LevelUpMessage actions={preview} emojis={guild.emojis} field={field} roles={guild.roles} />}
				</form.Field>

				<LevelUpMessageEmbed actions={preview} emojis={guild.emojis} roles={guild.roles} />

				<form.Field name="xpAnnounceLevels">{(field) => <AnnounceLevels field={field} />}</form.Field>

				<form.Field name="xpAnnounceMinimumLevel">{(field) => <AnnounceMinimumLevel field={field} />}</form.Field>

				<form.Field name="xpAnnounceMultipleOf">{(field) => <AnnounceMultipleOf field={field} />}</form.Field>

				<form.Field name="xpAnnounceOnlyXpRoles">{(field) => <AnnounceOnlyXpRoles field={field} />}</form.Field>
			</Section>

			<Section
				docsPath="/guides/leveling-role-rewards"
				id="role-rewards"
				name="Role Rewards"
				tooltip="Select different roles to reward your members with at different levels. You can reward multiple roles at the same level."
			>
				<form.Field mode="array" name="xpRoleRewards">
					{(field) => <LevelingRoleRewards field={field} premium={guild.premium} roles={guild.roles} />}
				</form.Field>

				<Separator />

				<form.Field name="noRoleRewardRoles">
					{(field) => (
						<LimitedRoleSelector
							docsPath="/guides/leveling-role-rewards#adding-the-no-role-reward-roles"
							field={field}
							inputId="no-role-rewards-roles"
							label={
								<>
									Add roles that will <span className="font-semibold">prevent</span> users getting any role rewards…
								</>
							}
							limit="noRoleRewardRoles"
							premium={guild.premium}
							roles={guild.roles}
							tooltip="Select roles that, irrespective of other roles a member holds, will prevent them from receiving role rewards."
						/>
					)}
				</form.Field>

				<Separator />

				<form.Field name="syncRoleRewardsOnJoin">{(field) => <SyncRoleRewardsOnJoin field={field} />}</form.Field>
			</Section>

			<Section
				docsPath="/guides/leveling-automation#automatically-resetting-levels"
				name="Automatically Resetting Levels"
				tooltip="Choose how a members levels are treated after being banned or leaving the server. The selected actions will not be reversible."
			>
				<Text>When do you want to automatically delete a users levels…</Text>

				<form.Field name="autoResetLevelsLeave">
					{(leaveField) => (
						<form.Field name="autoResetLevelsBan">
							{(banField) => <AutomaticallyResetLevels banField={banField} leaveField={leaveField} />}
						</form.Field>
					)}
				</form.Field>
			</Section>

			<Section
				docsPath="/guides/leveling-automation#server-wide-rank-card-colour"
				name="Server-Wide Default Customization"
				tooltip="Choose what colour will be displayed as the progress bar in the rand card image. If a member has set a personal rank card colour, this setting will be ignored for that member."
			>
				<Text>Set which colour the rank progress bar should be for your server members…</Text>

				<form.Field name="accentColour">{(field) => <DefaultRankCardColor field={field} />}</form.Field>
			</Section>

			<Section name="Web Leaderboard">
				<div className="mt-2 flex items-center">
					<Label htmlFor="vanity" sub={`Between ${MIN_VANITY_LENGTH}-${MAX_VANITY_LENGTH} alphanumeric characters`}>
						Set a vanity for your server's leaderboard URL…
					</Label>

					<DocsBubble
						path="/guides/setting-a-leaderboard-vanity-url"
						tooltip="A vanity that can be used to access your servers web leaderboard, instead of the standard server ID"
					/>
				</div>

				<form.Field name="vanity">
					{(field) => <LeaderboardVanity field={field} savedVanity={settings.vanity} />}
				</form.Field>

				<Separator />

				<form.Field name="leaderboardVisibility">
					{(field) => <EditLeaderboardVisibility field={field} guildId={guildId} nsfw={nsfw} />}
				</form.Field>
			</Section>
		</SettingsForm>
	);
}
