import { CreatableList } from "@/components/form/creatable-list.tsx";
import { Label } from "@/components/form/label.tsx";
import { Text } from "@/components/form/text.tsx";
import { ToggleField } from "@/components/form/toggle-field.tsx";
import { Separator } from "@/components/separator.tsx";
import { InactiveListField } from "@/modules/dashboard/inactive-list.tsx";
import { AutomaticallyResetLevels } from "@/modules/dashboard/leveling/automatically-reset-levels.tsx";
import { DefaultRankCardColor } from "@/modules/dashboard/leveling/default-rank-card-color.tsx";
import { LeaderboardVanity } from "@/modules/dashboard/leveling/leaderboard-vanity.tsx";
import { EditLeaderboardVisibility } from "@/modules/dashboard/leveling/leaderboard-visibility.tsx";
import { LevelUpMessageChannel } from "@/modules/dashboard/leveling/level-up-message-channel.tsx";
import {
	AnnounceLevels,
	AnnounceMinimumLevel,
	AnnounceMultipleOf,
	AnnounceOnlyXpRoles,
} from "@/modules/dashboard/leveling/level-up-message-conditions.tsx";
import { LevelUpMessageEmbed } from "@/modules/dashboard/leveling/level-up-message-embed.tsx";
import { levelUpMessagePlaceholders } from "@/modules/dashboard/leveling/level-up-message-placeholders.ts";
import { levelUpPreview } from "@/modules/dashboard/leveling/level-up-preview.ts";
import { LevelingChannelMode } from "@/modules/dashboard/leveling/leveling-channel-mode.tsx";
import { LevelingRoleRewards } from "@/modules/dashboard/leveling/leveling-role-rewards.tsx";
import { DEFAULT_XP_MESSAGE, MAX_XP_MESSAGE_LENGTH } from "@/modules/dashboard/leveling/limits.ts";
import { levelingSchema, levelingValues } from "@/modules/dashboard/leveling/schema.ts";
import { XpCurve } from "@/modules/dashboard/leveling/xp-curve.tsx";
import { XpGainInterval } from "@/modules/dashboard/leveling/xp-gain-interval.tsx";
import { XpPerMessageRange } from "@/modules/dashboard/leveling/xp-per-message-range.tsx";
import { LimitedSelector } from "@/modules/dashboard/limited-selector.tsx";
import { limitFor, limitLabel } from "@/modules/dashboard/limits.ts";
import { MessageField } from "@/modules/dashboard/messages/message-field.tsx";
import { PreviewButton } from "@/modules/dashboard/messages/preview/preview-button.tsx";
import { Section } from "@/modules/dashboard/section.tsx";
import { SettingsForm, useSettingsForm } from "@/modules/dashboard/settings-form.tsx";
import { SingleSelector } from "@/modules/dashboard/single-selector.tsx";

const prefixItem = (prefix: string) => ({ name: prefix });

export function LevelingPage({ guildId }: { readonly guildId: string }) {
	const settingsForm = useSettingsForm({
		guildId,
		schema: levelingSchema,
		values: (saved, { nsfw }) => levelingValues(saved, nsfw),
	});
	const { form, guild, settings } = settingsForm;

	// Beside the message and in the embed builder: each is a button with a dialog of its own
	const preview = <PreviewButton form={form} guild={guild} template={levelUpPreview} />;

	return (
		<SettingsForm
			description="Reward your member's activity with levels, role rewards and more!"
			section="leveling"
			settingId="levels"
			state={settingsForm}
		>
			<Section
				docsPath="/guides/setting-up-server-leveling#adding-leveling-channels"
				name="Leveling Channels"
				tooltip="Choose in which channels your members can gain experience."
			>
				<form.Field name="xpChannelMode">{(field) => <LevelingChannelMode field={field} />}</form.Field>

				<form.Field name="xpChannels">
					{(field) => (
						<LimitedSelector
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

				<form.Field name="xpInThreads">
					{(field) => (
						<ToggleField
							docsPath="/guides/leveling-automation#toggling-leveling-in-threads"
							field={field}
							tooltip="Choose if members can gain experience in threads/posts created in channels that are leveling channels."
						>
							Allow members to gain experience in threads?{" "}
						</ToggleField>
					)}
				</form.Field>
			</Section>

			<Section name="System Settings">
				<form.Field name="xpGainInterval">{(field) => <XpGainInterval field={field} />}</form.Field>

				<form.Field name="xpPerMessageMin">
					{(minField) => (
						<form.Field name="xpPerMessageMax">
							{(maxField) => <XpPerMessageRange maxField={maxField} minField={minField} />}
						</form.Field>
					)}
				</form.Field>

				<Separator />

				<form.Field name="xpFromCommands">
					{(field) => (
						<ToggleField field={field}>Allow members to gain experience from bot slash commands?</ToggleField>
					)}
				</form.Field>
			</Section>

			<Section name="XP Curve">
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
						<LimitedSelector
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
					{(field) => (
						<div className="flex flex-col gap-2">
							<CreatableList
								field={field}
								inputId="disallowed-leveling-prefixes"
								max={limitFor("xpDisallowedPrefixes", guild.premium)}
								placeholder="Type something and press enter, e.g. !"
							>
								<Label sub={limitLabel("xpDisallowedPrefixes")}>Prefixes</Label>
							</CreatableList>

							<InactiveListField
								field={field}
								item={prefixItem}
								noun="prefix"
								plural="prefixes"
								setting="xpDisallowedPrefixes"
							/>
						</div>
					)}
				</form.Field>
			</Section>

			<Section
				docsPath="/guides/leveling-role-rewards#adding-the-daily-top-leveling-role"
				name="All-time Leaderboard Champion"
				tooltip="Choose a role to give to the member that is at rank #1 on the leaderboard. This role is given out daily at 0:00 UTC to members level 10 or above."
			>
				<Text>Award the member with the highest level in your server (updated daily)…</Text>

				<form.Field name="topXpRole">
					{(field) => <SingleSelector field={field} inputId="all-time-leaderboard-champion" roles={guild.roles} />}
				</form.Field>

				<Separator />

				<Text>Set roles that won't be able to get the top leveling role…</Text>

				<form.Field name="noTopXpRoles">
					{(field) => (
						<LimitedSelector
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
					{(field) => (
						<MessageField
							actions={preview}
							defaultMessage={DEFAULT_XP_MESSAGE}
							docsHref="/docs/guides/customize-level-up-messages#conditional-variables"
							emojis={guild.emojis}
							field={field}
							hint={
								<>
									Wrap text in <code>{"{#level.10}…{/level.10}"}</code> to show it only at level 10, here or in the
									embed.
								</>
							}
							label="Set the level up message to say something custom…"
							max={MAX_XP_MESSAGE_LENGTH}
							placeholder="e.g. {user} has leveled up to **level {level}**!"
							placeholders={levelUpMessagePlaceholders}
							roles={guild.roles}
							sub={`Max. ${MAX_XP_MESSAGE_LENGTH.toLocaleString("en")} chars`}
						/>
					)}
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
					{(field) => (
						<LevelingRoleRewards
							field={field}
							premium={guild.premium}
							roles={guild.roles}
							savedIds={settings.xpRoleRewards.map(({ id }) => id)}
						/>
					)}
				</form.Field>

				<Separator />

				<form.Field name="noRoleRewardRoles">
					{(field) => (
						<LimitedSelector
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

				<form.Field name="syncRoleRewardsOnJoin">
					{(field) => (
						<ToggleField
							docsPath="/guides/leveling-role-rewards#syncing-role-rewards-on-join"
							field={field}
							tooltip="Choose if members should automatically receive their earned role rewards when they rejoin the server."
						>
							Automatically reassign role rewards to members when they rejoin the server?
						</ToggleField>
					)}
				</form.Field>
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
				<form.Field name="vanity">
					{(field) => <LeaderboardVanity field={field} savedVanity={settings.vanity} />}
				</form.Field>

				<Separator />

				<form.Field name="leaderboardVisibility">
					{(field) => <EditLeaderboardVisibility field={field} guildId={guildId} nsfw={guild.nsfw} />}
				</form.Field>
			</Section>
		</SettingsForm>
	);
}
