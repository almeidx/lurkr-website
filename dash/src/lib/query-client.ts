import { environmentManager, QueryClient, type QueryExecuteOptions, type QueryKey } from "@tanstack/react-query";
import { reportServerError } from "@/lib/server-error.ts";
import { Time } from "@/utils/time.ts";

function makeQueryClient() {
	return new QueryClient({
		defaultOptions: {
			queries: {
				// ky retries the API's transient failures itself, on the server and in the browser.
				retry: false,
				// Hydration keeps the server's `dataUpdatedAt`: a result that is already stale when the browser mounts would be
				// fetched a second time. This has to outlive the gap between the server resolving a query and the browser
				// hydrating it.
				staleTime: Time.Minutes,
			},
		},
	});
}

let browserQueryClient: QueryClient | undefined;

/**
 * A new client for every request on the server, where a shared one would serve one user's data into another user's
 * HTML, and a single one in the browser.
 */
export function getQueryClient() {
	if (environmentManager.isServer()) {
		return makeQueryClient();
	}

	browserQueryClient ??= makeQueryClient();
	return browserQueryClient;
}

// The page is the one to show a failure, and in the browser to log it. The server renders such a page without its data,
// for the browser to ask for it again, so nothing else there would tell of the failure.
function logOnServer(error: unknown) {
	if (import.meta.env.SSR) {
		reportServerError("Loading a query failed", error);
	}
}

/**
 * Starts loading `options` without waiting for it, for a route `loader` whose page reads the query with
 * `useSuspenseQuery`: the page shows its pending component in the meantime, and is the one to throw a failure.
 */
export function prefetch<Data, Key extends QueryKey>(
	queryClient: QueryClient,
	options: QueryExecuteOptions<Data, Error, Data, Data, Key>,
) {
	queryClient.query(options).catch(logOnServer);
}

/** `prefetch` that waits for the query to settle, for the `loader` of a page the browser renders (`ssr: "data-only"`). */
export async function prefetchSettled<Data, Key extends QueryKey>(
	queryClient: QueryClient,
	options: QueryExecuteOptions<Data, Error, Data, Data, Key>,
) {
	await queryClient.query(options).catch(logOnServer);
}
