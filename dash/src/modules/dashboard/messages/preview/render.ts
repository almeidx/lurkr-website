import { type QueryClient, queryOptions } from "@tanstack/react-query";
import { api } from "@/lib/api.ts";
import type { Embed } from "@/modules/dashboard/api-types.ts";
import { guildKeys } from "@/modules/dashboard/api.ts";
import type { Snowflake } from "@/utils/snowflake.ts";

// The templates as the editors hold them, saved or not, and the level or milestone they are rendered for
export type TemplateRenderRequest =
	| { readonly embed: Embed | null; readonly kind: "xp"; readonly level: number; readonly message: string | null }
	| { readonly kind: "milestone"; readonly message: string | null; readonly milestone: number };

// What the bot would send to Discord: `null` for a part it would not send
interface RenderedMessage {
	readonly content: string | null;
	readonly embed: Embed | null;
}

export function templateRenderQueryOptions(guildId: Snowflake, request: TemplateRenderRequest) {
	return queryOptions({
		queryFn: async ({ signal }) =>
			api.post(`guilds/${guildId}/templates/render`, { json: request, signal }).json<RenderedMessage>(),
		// Under the settings: the bot renders the templates with the saved XP curve and role rewards
		queryKey: [...guildKeys.settings(guildId), "templates", request] as const,
		// The same templates render the same until the settings are saved, which invalidates them. Nothing else asks
		// again: the route is rate limited.
		staleTime: Infinity,
	});
}

// Asks for what a dialog opens with, as its button is reached. A failure is not asked about again: "Try again" does.
export function prefetchTemplateRender(queryClient: QueryClient, guildId: Snowflake, request: TemplateRenderRequest) {
	const options = templateRenderQueryOptions(guildId, request);

	if (queryClient.getQueryState(options.queryKey)?.status !== "error") {
		void queryClient.prefetchQuery(options);
	}
}
