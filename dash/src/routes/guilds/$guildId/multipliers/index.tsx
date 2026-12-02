import { createFileRoute } from "@tanstack/react-router";
import { Form } from "@/components/dashboard/Form.tsx";
import { Section } from "@/components/dashboard/Section.tsx";
import { Separator } from "@/components/Separator.tsx";
import { pageHead } from "@/lib/head.ts";
import { getGuildSettings, saveSettings } from "@/routes/guilds/$guildId/-settings.ts";
import { GuildError } from "@/routes/guilds/$guildId/-unknown-guild.tsx";
import { GlobalMultipliers } from "./-01-global-multipliers.tsx";
import { VoteBoost } from "./-02-vote-boost.tsx";
import { MultipliersWithTargets } from "./-10-multipliers-with-targets.tsx";
import { multipliersSchema } from "./-schema.ts";

export const Route = createFileRoute("/guilds/$guildId/multipliers/")({
	component: Multipliers,
	errorComponent: GuildError,
	head: () =>
		pageHead({
			description: "Configure how much experience each member gains in your server!",
			title: "Multipliers Dashboard",
		}),
	loader: async ({ params }) => getGuildSettings({ data: params.guildId }),
});

function Multipliers() {
	const { guildId } = Route.useParams();
	const { guild, settings } = Route.useLoaderData();

	return (
		<Form
			action={async (values) => saveSettings(guildId, multipliersSchema(guild.premium), values)}
			description="Change who gains how much experience, and where!"
			title="Multipliers"
		>
			<Section id="global-multiplier" name="Global Multiplier">
				<GlobalMultipliers defaultValue={settings.xpGlobalMultiplier} />

				<Separator />

				<VoteBoost defaultValue={settings.voteBoostedXp} />
			</Section>

			<MultipliersWithTargets
				channels={guild.channels}
				defaultMultipliers={settings.xpMultipliers}
				premium={guild.premium}
				prioritiseMultiplierRoleHierarchy={settings.prioritiseMultiplierRoleHierarchy}
				roles={guild.roles}
			/>
		</Form>
	);
}
