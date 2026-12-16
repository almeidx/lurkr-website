import { createFileRoute } from "@tanstack/react-router";
import { FieldError } from "@/components/form/field-error.tsx";
import { Text } from "@/components/form/text.tsx";
import { Separator } from "@/components/separator.tsx";
import { pageHead } from "@/lib/head.ts";
import { prefetchSettled } from "@/lib/query-client.ts";
import { XpMultiplierType } from "@/modules/dashboard/api-types.ts";
import { guildSettingsQueryOptions } from "@/modules/dashboard/api.ts";
import { DashboardPageSkeleton } from "@/modules/dashboard/dashboard-page-skeleton.tsx";
import { GlobalMultipliers } from "@/modules/dashboard/multipliers/global-multipliers.tsx";
import { RoleMultiplierPriority } from "@/modules/dashboard/multipliers/role-multiplier-priority.tsx";
import { multipliersSchema, multipliersValues } from "@/modules/dashboard/multipliers/schema.ts";
import { TargetMultipliers } from "@/modules/dashboard/multipliers/target-multipliers.tsx";
import { VoteBoost } from "@/modules/dashboard/multipliers/vote-boost.tsx";
import { Section } from "@/modules/dashboard/section.tsx";
import { SettingsForm, useSettingsForm } from "@/modules/dashboard/settings-form.tsx";
import { GuildError } from "@/modules/dashboard/unknown-guild.tsx";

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
	ssr: "data-only",
});

function Multipliers() {
	const { guildId } = Route.useParams();
	const settingsForm = useSettingsForm({ guildId, schema: multipliersSchema, values: multipliersValues });
	const { form, guild } = settingsForm;

	return (
		<SettingsForm
			description="Change who gains how much experience, and where!"
			state={settingsForm}
			section="multipliers"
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
