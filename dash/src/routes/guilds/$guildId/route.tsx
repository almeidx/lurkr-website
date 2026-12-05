import { createFileRoute, isNotFound, Outlet } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { api } from "@/lib/api.ts";
import { getUserGuilds } from "@/lib/auth.ts";
import type { GuildMetadata } from "@/lib/guild.ts";
import type { Snowflake } from "@/utils/discord-cdn.ts";
import { isSnowflake } from "@/utils/is-snowflake.ts";
import { Time } from "@/utils/time.ts";
import { DashboardMenu } from "./-dashboard-menu.tsx";
import { orGuildNotFound } from "./-settings.ts";
import { GuildError, UnknownGuildOrMissingAccess } from "./-unknown-guild.tsx";

// A failure here would be caught above the dashboard, so the layout handles its own failures: all but the guild not
// existing or not being the user's to configure, which is a 404 for every page of the dashboard.
async function getGuildMetadata(guildId: Snowflake) {
	try {
		return await orGuildNotFound(api.get(`guilds/${guildId}/metadata`).json<GuildMetadata>());
	} catch (error) {
		if (isNotFound(error)) {
			throw error;
		}

		console.error("Failed to fetch guild metadata", error);
		return null;
	}
}

async function getBotGuilds() {
	try {
		const guilds = await getUserGuilds();
		return guilds?.filter((guild) => guild.botIn) ?? [];
	} catch (error) {
		console.error("Failed to fetch the user's guilds", error);
		return [];
	}
}

const getDashboardLayout = createServerFn()
	.validator((guildId: string) => guildId)
	.handler(async ({ data: guildId }) => {
		if (!isSnowflake(guildId)) {
			return null;
		}

		const [guild, guilds] = await Promise.all([getGuildMetadata(guildId), getBotGuilds()]);

		return guild ? { guild, guilds } : null;
	});

export const Route = createFileRoute("/guilds/$guildId")({
	component: DashboardLayout,
	errorComponent: GuildError,
	loader: async ({ params }) => getDashboardLayout({ data: params.guildId }),
	notFoundComponent: UnknownGuildOrMissingAccess,
	staleTime: Time.Minutes,
});

function DashboardLayout() {
	const layout = Route.useLoaderData();

	if (!layout) {
		return <UnknownGuildOrMissingAccess />;
	}

	return (
		<div className="flex justify-center text-foreground">
			<div className="relative container mt-5 flex">
				<div className="hidden flex-col py-4 md:mr-4 md:flex md:border-r md:border-border">
					<DashboardMenu guild={layout.guild} guilds={layout.guilds} />
				</div>

				<Outlet />
			</div>
		</div>
	);
}
