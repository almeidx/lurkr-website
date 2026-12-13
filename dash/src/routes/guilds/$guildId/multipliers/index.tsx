import { createFileRoute } from "@tanstack/react-router";
import { DashboardPageSkeleton } from "@/components/dashboard/DashboardPageSkeleton.tsx";
import { FieldError } from "@/components/dashboard/FieldError.tsx";
import { SettingsForm, useSettingsForm } from "@/components/dashboard/Form.tsx";
import { Section } from "@/components/dashboard/Section.tsx";
import { Text } from "@/components/dashboard/Text.tsx";
import { Separator } from "@/components/Separator.tsx";
import { XpMultiplierType } from "@/lib/guild.ts";
import { pageHead } from "@/lib/head.ts";
import { prefetchSettled } from "@/lib/query-client.ts";
import { guildSettingsQueryOptions } from "@/routes/guilds/$guildId/-settings.ts";
import { GuildError } from "@/routes/guilds/$guildId/-unknown-guild.tsx";
import { GlobalMultipliers } from "./-01-global-multipliers.tsx";
import { VoteBoost } from "./-02-vote-boost.tsx";
import { TargetMultipliers } from "./-11-target-multipliers.tsx";
import { RoleMultiplierPriority } from "./-12-role-multiplier-priority.tsx";
import { multipliersSchema, multipliersValues } from "./-schema.ts";

export const Route = createFileRoute("/guilds/$guildId/multipliers/")({
	component: Multipliers,
	errorComponent: GuildError,
	head: () =>
		pageHead({
			description: "Configure how much experience each member gains in your server!",
			title: "Multipliers Dashboard",
		}),
	loader: async ({ context, params }) =>
		prefetchSettled(context.queryClient, guildSettingsQueryOptions(params.guildId)),
	pendingComponent: DashboardPageSkeleton,
	// The browser renders the form: see "Loading a page" in .agents/rules/data-fetching.md
	ssr: "data-only",
});

function Multipliers() {
	const { guildId } = Route.useParams();
	const { form, guild, lastSave } = useSettingsForm({ guildId, schema: multipliersSchema, values: multipliersValues });

	return (
		<SettingsForm
			description="Change who gains how much experience, and where!"
			form={form}
			lastSave={lastSave}
			title="Multipliers"
		>
			<Section id="global-multiplier" name="Global Multiplier">
				<form.Field name="xpGlobalMultiplier">{(field) => <GlobalMultipliers field={field} />}</form.Field>

				<Separator />

				<form.Field name="voteBoostedXp">{(field) => <VoteBoost field={field} />}</form.Field>
			</Section>

			{/* Role and channel multipliers are one list, whose limit counts both */}
			<form.Field mode="array" name="xpMultipliers">
				{(field) => (
					<>
						<Section name="Role Multipliers">
							<Text
								docsPath="/guides/setting-up-leveling-multipliers#setting-role-multipliers"
								tooltip="Choose certain roles that, if a member has at least one of, will multiply with the global multiplier. The end multiplier is calculated by this formula: Global Multiplier x Channel Multiplier x Role Multiplier."
							>
								Setup role multipliers that only apply to members in those roles…
							</Text>

							<TargetMultipliers
								channels={guild.channels}
								field={field}
								premium={guild.premium}
								roles={guild.roles}
								type={XpMultiplierType.Role}
							/>

							<FieldError field={field} />

							<Separator />

							<Text
								docsPath="/guides/setting-up-leveling-multipliers#changing-role-multiplier-hierarchy"
								tooltip="Changes the behaviour when more than one assigned role has different multipliers attached. Either the highest role as it appears in the server settings menu is chosen, or the role with the highest multiplier."
							>
								When more than one role multiplier applies, use the one with…
							</Text>

							<form.Field name="prioritiseMultiplierRoleHierarchy">
								{(priority) => <RoleMultiplierPriority field={priority} />}
							</form.Field>
						</Section>

						<Section name="Channel Multipliers">
							<Text
								docsPath="/guides/setting-up-leveling-multipliers#setting-channel-multipliers"
								tooltip="Choose certain channels that, if a member is chatting in one of those channels, will multiply with the global multiplier. The end multiplier is calculated by this formula: Global Multiplier x Channel Multiplier x Role Multiplier."
							>
								Setup channel multipliers that only apply to members chatting in those channels…
							</Text>

							<TargetMultipliers
								channels={guild.channels}
								field={field}
								premium={guild.premium}
								roles={guild.roles}
								type={XpMultiplierType.Channel}
							/>
						</Section>
					</>
				)}
			</form.Field>
		</SettingsForm>
	);
}
