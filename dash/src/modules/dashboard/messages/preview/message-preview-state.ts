import type { UseQueryResult } from "@tanstack/react-query";
import type { RenderedMessage } from "@/modules/dashboard/messages/preview/api-types.ts";

/**
 * What the preview shows. The last message stays in its place while the one of other templates, or of another example
 * value, loads (`replacing`) or has failed to (`failed`). A message is asked for again once the settings are saved: it is
 * still the one asked for while that loads (`refreshing`) or has failed to (`refresh-failed`).
 */
export type MessagePreviewState =
	| { readonly issues: readonly string[]; readonly status: "issues" }
	| { readonly status: "loading" }
	| { readonly message: RenderedMessage; readonly status: "ready" | "refreshing" | "replacing" }
	| { readonly error: Error; readonly message: RenderedMessage | null; readonly status: "failed" }
	| {
			readonly error: Error;
			// Without a message of its own, a query that is asked again is loading and no longer failed
			readonly isRetrying: boolean;
			readonly message: RenderedMessage;
			readonly status: "refresh-failed";
	  };

/** The state of the preview of `query`, whose templates the form has `issues` with. `lastMessage` is the last it had. */
export function messagePreviewState({ issues, lastMessage, query }: MessagePreviewSources): MessagePreviewState {
	const { data, error, isFetching } = query;

	if (issues?.length) return { issues, status: "issues" };

	if (data) {
		return error
			? { error, isRetrying: isFetching, message: data, status: "refresh-failed" }
			: { message: data, status: isFetching ? "refreshing" : "ready" };
	}

	if (error) return { error, message: lastMessage, status: "failed" };

	return lastMessage ? { message: lastMessage, status: "replacing" } : { status: "loading" };
}

interface MessagePreviewSources {
	readonly issues: readonly string[] | undefined;
	readonly lastMessage: RenderedMessage | null;
	readonly query: Pick<UseQueryResult<RenderedMessage>, "data" | "error" | "isFetching">;
}
