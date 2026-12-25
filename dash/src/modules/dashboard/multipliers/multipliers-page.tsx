import { ExternalLink } from "@/components/external-link.tsx";
import { FieldError } from "@/components/form/field-error.tsx";
import { Text } from "@/components/form/text.tsx";
import { ToggleField } from "@/components/form/toggle-field.tsx";
import { Separator } from "@/components/separator.tsx";
import { TOPGG_URL } from "@/lib/shared-links.ts";
import { GlobalMultipliers } from "@/modules/dashboard/multipliers/global-multipliers.tsx";
import { MultiplierMode } from "@/modules/dashboard/multipliers/multiplier-mode.tsx";
import { RoleMultiplierPriority } from "@/modules/dashboard/multipliers/role-multiplier-priority.tsx";
import { multipliersSchema, multipliersValues } from "@/modules/dashboard/multipliers/schema.ts";
import { InactiveMultipliersWarning, TargetMultipliers } from "@/modules/dashboard/multipliers/target-multipliers.tsx";
import { Section } from "@/modules/dashboard/section.tsx";
import { SettingsForm, useSettingsForm } from "@/modules/dashboard/settings-form.tsx";

export function MultipliersPage({ guildId }: { readonly guildId: string }) {
	const settingsForm = useSettingsForm({ guildId, schema: multipliersSchema, values: multipliersValues });
	const { form, guild, settings } = settingsForm;
	const savedIds = settings.xpMultipliers.map(({ id }) => id);

	return (
		<SettingsForm
			description="Change who gains how much experience, and where!"
			section="multipliers"
			state={settingsForm}
		>
			<Section id="global-multiplier" name="Global Multiplier">
				<form.Field name="xpGlobalMultiplier">{(field) => <GlobalMultipliers field={field} />}</form.Field>

				<Separator />

				<form.Field name="voteBoostedXp">
					{(field) => (
						<ToggleField
							docsPath="/guides/setting-up-leveling-multipliers#toggling-vote-boosting-leveling"
							field={field}
							tooltip="Users that vote for Lurkr on top.gg will gain 20% more experience."
						>
							<span className="whitespace-normal">
								Allow users that vote for Lurkr on{" "}
								<ExternalLink
									className="transition-colors hover:text-blurple"
									href={`${TOPGG_URL}&utm_campaign=multipliers`}
								>
									top.gg
								</ExternalLink>{" "}
								to gain 20% more experience?{" "}
							</span>
						</ToggleField>
					)}
				</form.Field>
			</Section>

			<Section
				docsPath="/guides/setting-up-leveling-multipliers#changing-how-multipliers-combine"
				id="combining-multipliers"
				name="Combining Multipliers"
				tooltip="A message can have a global, a channel and a role multiplier at once. This decides how they become the one multiplier that message's experience is multiplied by."
			>
				<form.Field name="xpMultiplierMode">{(field) => <MultiplierMode field={field} />}</form.Field>
			</Section>

			{/* Role and channel multipliers are one list, whose limit counts both */}
			<form.Field mode="array" name="xpMultipliers">
				{(field) => (
					<>
						<Section name="Role Multipliers">
							<Text
								docsPath="/guides/setting-up-leveling-multipliers#setting-role-multipliers"
								tooltip="Choose certain roles that, if a member has at least one of, change how much experience that member gains. How a role multiplier combines with the global and channel multipliers is set under Combining Multipliers."
							>
								Setup role multipliers that only apply to members in those roles…
							</Text>

							<TargetMultipliers field={field} premium={guild.premium} roles={guild.roles} savedIds={savedIds} />

							<FieldError field={field} />

							<InactiveMultipliersWarning field={field} savedIds={savedIds} />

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
								tooltip="Choose certain channels that, if a member is chatting in one of those channels, change how much experience that member gains. How a channel multiplier combines with the global and role multipliers is set under Combining Multipliers."
							>
								Setup channel multipliers that only apply to members chatting in those channels…
							</Text>

							<TargetMultipliers channels={guild.channels} field={field} premium={guild.premium} savedIds={savedIds} />

							{/* Either list edits the one setting, so the warning shows under both */}
							<InactiveMultipliersWarning field={field} savedIds={savedIds} />
						</Section>
					</>
				)}
			</form.Field>
		</SettingsForm>
	);
}
