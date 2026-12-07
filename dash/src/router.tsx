import { createRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";
import { createIsomorphicFn, getGlobalStartContext } from "@tanstack/react-start";
import { PagePending } from "@/components/page-pending.tsx";
import { NotFound, RouteError } from "@/components/route-errors.tsx";
import { getQueryClient } from "@/lib/query-client.ts";
import { reportServerError } from "@/lib/server-error.ts";
import { routeTree } from "./routeTree.gen.ts";

const getNonce = createIsomorphicFn()
	.server(() => getGlobalStartContext()?.nonce)
	.client(() => document.querySelector<HTMLMetaElement>('meta[property="csp-nonce"]')?.content);

export function getRouter() {
	const queryClient = getQueryClient();
	const router = createRouter({
		context: { queryClient },
		defaultErrorComponent: RouteError,
		defaultNotFoundComponent: NotFound,
		// A page whose code or data is still loading is replaced by its pending component at once, instead of leaving the
		// previous page on screen until the next one is ready.
		defaultPendingComponent: PagePending,
		defaultPendingMinMs: 0,
		defaultPendingMs: 0,
		defaultPreload: "intent",
		// TanStack Query decides what is fresh: the router runs every preload's loader, which reads the query cache.
		defaultPreloadStaleTime: 0,
		routeTree,
		scrollRestoration: true,
		ssr: { nonce: getNonce() },
	});

	if (import.meta.env.SSR) {
		for (const route of Object.values(router.routesById)) {
			route.options.onError ??= (error: unknown) => {
				throw reportServerError(`Loading route ${route.id} failed`, error);
			};
		}
	}

	setupRouterSsrQueryIntegration({
		// Only results: a failure would reach the browser as a plain `Error`, without the status the error checks read, and
		// would skip the browser's own fetch of it.
		dehydrateOptions: { shouldDehydrateQuery: (query) => query.state.status === "success" },
		queryClient,
		router,
	});

	return router;
}

declare module "@tanstack/react-router" {
	interface Register {
		router: ReturnType<typeof getRouter>;
	}
}
