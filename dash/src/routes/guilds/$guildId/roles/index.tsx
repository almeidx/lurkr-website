import { createFileRoute } from "@tanstack/react-router";
import { DashboardPageSkeleton } from "@/components/dashboard/DashboardPageSkeleton.tsx";
import { SettingsForm, useSettingsForm } from "@/components/dashboard/Form.tsx";
import { LimitedRoleSelector } from "@/components/dashboard/LimitedRoleSelector.tsx";
import { Section } from "@/components/dashboard/Section.tsx";
import { Text } from "@/components/dashboard/Text.tsx";
import { Separator } from "@/components/Separator.tsx";
import { pageHead } from "@/lib/head.ts";
import { prefetchSettled } from "@/lib/query-client.ts";
import { guildSettingsQueryOptions } from "@/routes/guilds/$guildId/-settings.ts";
import { GuildError } from "@/routes/guilds/$guildId/-unknown-guild.tsx";
import { OnJoinRolesDelay } from "./-02-on-join-roles-delay.tsx";
import { OnJoinRolesForBadges } from "./-10-on-join-roles-for-badges.tsx";
import { MentionCooldownRoles } from "./-20-mention-cooldown-roles.tsx";
import { MentionCooldown } from "./-21-mention-cooldown.tsx";
import { MentionCooldownWarnings } from "./-22-mention-cooldown-warnings.tsx";
import { rolesSchema, rolesValues } from "./-schema.ts";

export const Route = createFileRoute("/guilds/$guildId/roles/")({
	component: Roles,
	errorComponent: GuildError,
	head: () =>
		pageHead({
			description: "Automatically assign roles to users and avoid role mentions spam!",
			title: "Roles Dashboard",
		}),
	loader: async ({ context, params }) =>
		prefetchSettled(context.queryClient, guildSettingsQueryOptions(params.guildId)),
	pendingComponent: DashboardPageSkeleton,
	// The browser renders the form: see "Loading a page" in .agents/rules/data-fetching.md
	ssr: "data-only",
});

function Roles() {
	const { guildId } = Route.useParams();
	const { form, guild, lastSave, settings } = useSettingsForm({ guildId, schema: rolesSchema, values: rolesValues });

	return (
		<SettingsForm
			description="Automatically assign roles to users and avoid role mentions spam!"
			form={form}
			lastSave={lastSave}
			title="Role Management"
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
						<LimitedRoleSelector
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

				<Text
					docsPath="/guides/automatically-added-roles-with-timeout#setting-your-timeout"
					htmlFor="autoRoleTimeout"
					tooltip="This can be changed to wait a certain amount of time before giving the role, to make sure the Discord Verification Level settings are not bypassed. Immediately assigning a role will bypass the 10 minute timer for a new member."
				>
					Set the time between joining and getting the role(s)…
				</Text>

				<form.Field name="autoRoleTimeout">{(field) => <OnJoinRolesDelay field={field} />}</form.Field>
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

				<Text
					docsPath="/guides/automatic-role-mention-cooldown#setting-up-the-cooldown-time"
					htmlFor="mentionCooldown"
					tooltip="Choose the time it takes to mention the role(s) again after they were first mentioned."
				>
					Set how long the roles will be unmentionable for…
				</Text>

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
						/>
					)}
				</form.Subscribe>
			</Section>
		</SettingsForm>
	);
}
