import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/head.ts";
import { prefetchSettled } from "@/lib/query-client.ts";
import { guildSettingsQueryOptions } from "@/modules/dashboard/api.ts";
import { LevelingPageSkeleton } from "@/modules/dashboard/leveling/leveling-page-skeleton.tsx";
import { LevelingPage } from "@/modules/dashboard/leveling/leveling-page.tsx";
import { GuildError } from "@/modules/dashboard/unknown-guild.tsx";

export const Route = createFileRoute("/guilds/$guildId/leveling/")({
	component: Leveling,
	errorComponent: GuildError,
	head: () =>
		pageHead({
			description: "Configure your server's leveling system with Lurkr!",
			title: "Leveling Dashboard",
		}),
	loader: async ({ context, params }) =>
		prefetchSettled(context.queryClient, guildSettingsQueryOptions(params.guildId)),
	pendingComponent: LevelingPageSkeleton,
	ssr: "data-only",
});

function Leveling() {
	const { guildId } = Route.useParams();
	return <LevelingPage guildId={guildId} />;
}
