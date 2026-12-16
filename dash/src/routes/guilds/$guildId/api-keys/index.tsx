import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/head.ts";
import { prefetch } from "@/lib/query-client.ts";
import { ApiKeysPageSkeleton } from "@/modules/dashboard/api-keys/api-keys-page-skeleton.tsx";
import { ApiKeysPage } from "@/modules/dashboard/api-keys/api-keys-page.tsx";
import { guildApiKeysQueryOptions } from "@/modules/dashboard/api-keys/api.ts";
import { GuildError } from "@/modules/dashboard/unknown-guild.tsx";
import { currentUserQueryOptions } from "@/modules/session/api.ts";

export const Route = createFileRoute("/guilds/$guildId/api-keys/")({
	component: ApiKeys,
	errorComponent: GuildError,
	head: () => pageHead({ description: "Review and revoke the API keys with access to your server", title: "API Keys" }),
	loader: ({ context, params }) => {
		prefetch(context.queryClient, currentUserQueryOptions());
		prefetch(context.queryClient, guildApiKeysQueryOptions(params.guildId));
	},
	pendingComponent: ApiKeysPageSkeleton,
});

function ApiKeys() {
	const { guildId } = Route.useParams();
	return <ApiKeysPage guildId={guildId} />;
}
