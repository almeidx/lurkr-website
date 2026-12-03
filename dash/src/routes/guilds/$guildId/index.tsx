import { Chip, Typography } from "@heroui/react";
import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import fallbackAvatarImg from "@/assets/fallback-avatar.webp";
import { DocsBubble } from "@/components/dashboard/DocsBubble.tsx";
import { ImageWithFallback } from "@/components/ImageWithFallback.tsx";
import { api } from "@/lib/api.ts";
import type { User } from "@/lib/auth.ts";
import { pageHead } from "@/lib/head.ts";
import { userAvatar } from "@/utils/discord-cdn.ts";
import { greeting, timePeriod } from "@/utils/time-of-day.ts";
import { Time } from "@/utils/time.ts";
import { ItemStatus } from "./-item-status.tsx";
import { type GuildOverview, resolveOverviewStatuses } from "./-resolve-overview-statuses.ts";
import { assertGuildId, orGuildNotFound } from "./-settings.ts";
import { GuildError } from "./-unknown-guild.tsx";

const getDashboardOverview = createServerFn()
	.validator((guildId: string) => guildId)
	.handler(async ({ data: guildId }) => {
		assertGuildId(guildId);

		const [overview, user] = await orGuildNotFound(
			Promise.all([api.get(`guilds/${guildId}/overview`).json<GuildOverview>(), api.get("users/@me").json<User>()]),
		);

		return { greeting: greeting(user.globalName ?? user.username), overview, timePeriod: timePeriod(), user };
	});

export const Route = createFileRoute("/guilds/$guildId/")({
	component: Dashboard,
	errorComponent: GuildError,
	head: () => pageHead({ description: "Configure your server with Lurkr!", title: "Dashboard Overview" }),
	loader: async ({ params }) => getDashboardOverview({ data: params.guildId }),
	staleTime: 30 * Time.Seconds,
});

function Dashboard() {
	const { greeting, overview, timePeriod, user } = Route.useLoaderData();

	const statuses = resolveOverviewStatuses(overview);

	return (
		<div className="mb-4 flex flex-col p-4">
			<div className="flex h-fit gap-5">
				<ImageWithFallback
					alt="Your profile picture"
					className="hidden size-28 rounded-full md:block"
					fallback={fallbackAvatarImg}
					height={100}
					src={userAvatar(user.id, user.avatar)}
					width={100}
				/>

				<div>
					<Typography
						className="mb-4"
						render={({ children, ...domProps }) => <h2 {...domProps}>{children}</h2>}
						type="h3"
					>
						{greeting}
					</Typography>

					<p className="text-base whitespace-pre-wrap text-muted">
						What would you like to configure {timePeriod}?{"\n"}
						Below you can find a troubleshooting overview to see if any changes are necessary to your server!
					</p>
				</div>
			</div>

			<Typography
				className="mt-10 mb-4 flex items-center"
				render={({ children, ...domProps }) => <h3 {...domProps}>{children}</h3>}
				type="h5"
			>
				Configuration Overview
				<DocsBubble
					path="/config-commands/config/troubleshoot"
					tooltip="Learn more about the config troubleshoot system"
				/>
				<Chip className="ml-2" color="danger" variant="primary">
					BETA
				</Chip>
			</Typography>

			<p className="text-sm text-muted">Click on the glowing options to find out more!</p>

			<div className="mt-6 flex max-w-6xl flex-wrap gap-x-8 gap-y-6 md:mt-12 md:gap-y-10">
				{statuses.map(({ description, name, type }) => (
					<ItemStatus description={description} key={name} name={name} type={type} />
				))}
			</div>
		</div>
	);
}
