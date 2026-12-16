import { Chip, Skeleton } from "@heroui/react";
import { typographyVariants } from "@heroui/styles";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import type { ReactNode } from "react";
import fallbackAvatarImg from "@/assets/fallback-avatar.webp";
import { DocsBubble } from "@/components/docs-bubble.tsx";
import { ImageWithFallback } from "@/components/image-with-fallback.tsx";
import { api } from "@/lib/api.ts";
import { pageHead } from "@/lib/head.ts";
import { prefetch } from "@/lib/query-client.ts";
import { queryKeys } from "@/lib/query-keys.ts";
import { greeting, timePeriod } from "@/lib/time-of-day.ts";
import { assertGuildId, orGuildNotFound } from "@/modules/dashboard/api.ts";
import { ItemStatus } from "@/modules/dashboard/overview/item-status.tsx";
import {
	type GuildOverview,
	OVERVIEW_ITEM_COUNT,
	resolveOverviewStatuses,
} from "@/modules/dashboard/overview/overview-statuses.ts";
import { GuildError, UnknownGuildOrMissingAccess } from "@/modules/dashboard/unknown-guild.tsx";
import { currentUserQueryOptions } from "@/modules/session/queries.ts";
import { userAvatar } from "@/utils/discord-cdn.ts";
import { Time } from "@/utils/time.ts";

const getGuildOverview = createServerFn()
	.validator((guildId: string) => guildId)
	.handler(async ({ data: guildId }) => {
		assertGuildId(guildId);

		return orGuildNotFound(api.get(`guilds/${guildId}/overview`).json<GuildOverview>());
	});

function guildOverviewQueryOptions(guildId: string) {
	return queryOptions({
		queryFn: async () => getGuildOverview({ data: guildId }),
		queryKey: queryKeys.guildOverview(guildId),
		staleTime: 30 * Time.Seconds,
	});
}

export const Route = createFileRoute("/guilds/$guildId/")({
	component: Dashboard,
	errorComponent: GuildError,
	head: () => pageHead({ description: "Configure your server with Lurkr!", title: "Dashboard Overview" }),
	loader: ({ context, params }) => {
		prefetch(context.queryClient, currentUserQueryOptions());
		prefetch(context.queryClient, guildOverviewQueryOptions(params.guildId));
	},
	pendingComponent: DashboardPending,
});

function Dashboard() {
	const { guildId } = Route.useParams();
	const { data: user } = useSuspenseQuery(currentUserQueryOptions());
	const { data: overview } = useSuspenseQuery(guildOverviewQueryOptions(guildId));

	// The token expired since the layout loaded
	if (!user) {
		return <UnknownGuildOrMissingAccess />;
	}

	return (
		<OverviewPage
			avatar={
				<ImageWithFallback
					alt="Your profile picture"
					className="hidden size-28 rounded-full md:block"
					fallback={fallbackAvatarImg}
					height={100}
					src={userAvatar(user.id, user.avatar)}
					width={100}
				/>
			}
			heading={
				// The server greets by the time where Cloudflare places the user, the browser by its own clock: the server's
				// greeting stays when the two disagree
				<h2 className={typographyVariants({ type: "h3" }).base({ className: "mb-4" })} suppressHydrationWarning>
					{greeting(user.globalName ?? user.username)}
				</h2>
			}
			intro={
				<p className="text-base whitespace-pre-wrap text-muted" suppressHydrationWarning>
					What would you like to configure {timePeriod()}?{"\n"}
					Below you can find a troubleshooting overview to see if any changes are necessary to your server!
				</p>
			}
		>
			{resolveOverviewStatuses(overview).map(({ description, name, type }) => (
				<ItemStatus description={description} key={name} name={name} type={type} />
			))}
		</OverviewPage>
	);
}

function DashboardPending() {
	return (
		<OverviewPage
			avatar={<Skeleton className="hidden size-28 shrink-0 rounded-full md:block" />}
			heading={<Skeleton className="mb-4 h-8 w-72 max-w-full rounded-lg" />}
			intro={
				// Two lines of text
				<div className="space-y-1 py-0.5">
					<Skeleton className="h-5 w-64 max-w-full rounded-lg" />
					<Skeleton className="h-5 w-xl max-w-full rounded-lg" />
				</div>
			}
		>
			{Array.from({ length: OVERVIEW_ITEM_COUNT }, (_, index) => (
				// oxlint-disable-next-line react/no-array-index-key -- a fixed list of placeholders
				<div className="flex w-full items-center gap-4 sm:w-auto sm:min-w-80" key={index}>
					<Skeleton className="size-9 shrink-0 rounded-xl" />
					<Skeleton className="h-4 w-44 rounded-lg" />
				</div>
			))}
		</OverviewPage>
	);
}

function OverviewPage({ avatar, children, heading, intro }: OverviewPageProps) {
	return (
		<div className="mb-4 flex flex-col p-4">
			<div className="flex h-fit gap-5">
				{avatar}

				<div>
					{heading}
					{intro}
				</div>
			</div>

			<h3 className={typographyVariants({ type: "h5" }).base({ className: "mt-10 mb-4 flex items-center" })}>
				Configuration Overview
				<DocsBubble
					path="/config-commands/config/troubleshoot"
					tooltip="Learn more about the config troubleshoot system"
				/>
				<Chip className="ml-2" color="danger" variant="primary">
					BETA
				</Chip>
			</h3>

			<p className="text-sm text-muted">Click on the glowing options to find out more!</p>

			<div className="mt-6 flex max-w-6xl flex-wrap gap-x-8 gap-y-6 md:mt-12 md:gap-y-10">{children}</div>
		</div>
	);
}

interface OverviewPageProps {
	readonly avatar: ReactNode;
	readonly children: ReactNode;
	readonly heading: ReactNode;
	readonly intro: ReactNode;
}
