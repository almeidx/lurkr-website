import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/head.ts";
import { prefetch } from "@/lib/query-client.ts";
import { GuildListPageSkeleton } from "@/modules/dashboard/guild-list-page-skeleton.tsx";
import { GuildListPage } from "@/modules/dashboard/guild-list-page.tsx";
import { currentUserQueryOptions, userGuildsQueryOptions } from "@/modules/session/api.ts";

export const Route = createFileRoute("/guilds/")({
	component: GuildListPage,
	head: () => pageHead({ description: "Configure your server with Lurkr!", title: "Dashboards" }),
	loader: ({ context }) => {
		prefetch(context.queryClient, currentUserQueryOptions());
		prefetch(context.queryClient, userGuildsQueryOptions());
	},
	pendingComponent: GuildListPageSkeleton,
});
