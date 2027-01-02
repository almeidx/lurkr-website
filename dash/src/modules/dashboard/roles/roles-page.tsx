import { Text } from "@/components/form/text.tsx";
import { ToggleField } from "@/components/form/toggle-field.tsx";
import { Separator } from "@/components/separator.tsx";
import { LimitedSelector } from "@/modules/dashboard/limited-selector.tsx";
import { MentionCooldownRoles } from "@/modules/dashboard/roles/mention-cooldown-roles.tsx";
import { MentionCooldownWarnings } from "@/modules/dashboard/roles/mention-cooldown-warnings.tsx";
import { MentionCooldown } from "@/modules/dashboard/roles/mention-cooldown.tsx";
import { OnJoinRolesDelay } from "@/modules/dashboard/roles/on-join-roles-delay.tsx";
import { OnJoinRolesForBadges } from "@/modules/dashboard/roles/on-join-roles-for-badges.tsx";
import { rolesSchema, rolesValues } from "@/modules/dashboard/roles/schema.ts";
import { Section } from "@/modules/dashboard/section.tsx";
import { SettingsForm, useSettingsForm } from "@/modules/dashboard/settings-form.tsx";

export function RolesPage({ guildId }: { readonly guildId: string }) {
	const settingsForm = useSettingsForm({ guildId, schema: rolesSchema, values: rolesValues });
	const { form, guild, lastSave, settings } = settingsForm;

	return (
		<SettingsForm
			description="Automatically assign roles to users and avoid role mentions spam!"
			section="roles"
			state={settingsForm}
		>
			<Section
				docsPath="/guides/automatically-added-roles-with-timeout"
				name="On Join Roles"
				tooltip="Select roles that will be assigned to every member who joins your server."
			>
				<Text>
					Automatically assign <span className="font-semibold text-foreground">every</span> user who joins a role(s)…
				</Text>

				<form.Field name="autoRole">
					{(field) => (
						<LimitedSelector
							field={field}
							inputId="on-join-roles"
							label="Roles"
							limit="autoRole"
							premium={guild.premium}
							roles={guild.roles}
						/>
					)}
				</form.Field>

				<Separator />

				<form.Field name="autoRoleTimeout">{(field) => <OnJoinRolesDelay field={field} />}</form.Field>

				<Separator />

				<form.Field name="autoRoleWaitForRules">
					{(field) => (
						<ToggleField
							docsPath="/guides/automatically-added-roles-with-timeout#waiting-for-the-server-rules"
							field={field}
							tooltip="New members who have to accept your server's rules get their On Join Roles, including those for badges, their Milestone Reward Roles and their Role Rewards only once they accept. If you have also set a time between joining and getting the roles, both have to pass. This changes nothing if your server has no rules that members must accept."
						>
							Wait until new members accept the server rules?
						</ToggleField>
					)}
				</form.Field>
			</Section>

			<Section name="On Join Roles for Badges">
				<Text
					docsPath="/guides/automatically-added-roles-with-timeout#setting-badge-specific-on-join-roles"
					tooltip="Select roles that will be assigned to every new member who joins, depending on if they have a Discord Badge. If you have set a time between joining and getting the roles, this will also wait the set amount of time before assigning."
				>
					Set roles to be Discord badge-specific…
				</Text>

				<form.Field mode="array" name="autoRoleFlags">
					{(field) => <OnJoinRolesForBadges field={field} roles={guild.roles} />}
				</form.Field>
			</Section>

			<Section
				docsPath="/guides/automatic-role-mention-cooldown"
				name="Role Mention Cooldown"
				tooltip="Choose if certain roles should be mentionable by regular members, and for how long they should not be mentionable, after having been mentioned once. This is to avoid spam pings for Moderators or Admins."
			>
				<Text>Set which role(s) should get a cooldown when mentioned…</Text>

				<form.Field name="mentionCooldownRoles">
					{(field) => <MentionCooldownRoles field={field} roles={guild.roles} />}
				</form.Field>

				<Separator />

				<form.Field name="mentionCooldown">
					{(field) => <MentionCooldown field={field} premium={guild.premium} />}
				</form.Field>

				<form.Subscribe
					selector={(state) => [state.values.mentionCooldown, state.values.mentionCooldownRoles] as const}
				>
					{([mentionCooldown, mentionCooldownRoles]) => (
						<MentionCooldownWarnings
							cooldown={mentionCooldown}
							mentionedRoleIds={guild.mentionedRoleIds}
							roleIds={mentionCooldownRoles}
							roles={guild.roles}
							savedCooldown={settings.mentionCooldown}
							savedRoleIds={settings.mentionCooldownRoles}
							untrackedRoleIds={lastSave?.untrackedMentionedRoleIds ?? []}
						/>
					)}
				</form.Subscribe>
			</Section>
		</SettingsForm>
	);
}
