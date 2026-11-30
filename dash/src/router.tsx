import { createRouter } from "@tanstack/react-router";
import { createIsomorphicFn, getGlobalStartContext } from "@tanstack/react-start";
import { NotFound, RouteError } from "@/components/route-errors.tsx";
import { reportServerError } from "@/lib/server-error.ts";
import { routeTree } from "./routeTree.gen.ts";

const getNonce = createIsomorphicFn()
	.server(() => getGlobalStartContext()?.nonce)
	.client(() => document.querySelector<HTMLMetaElement>('meta[property="csp-nonce"]')?.content);

export function getRouter() {
	const router = createRouter({
		defaultErrorComponent: RouteError,
		defaultNotFoundComponent: NotFound,
		defaultPreload: "intent",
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

	return router;
}

declare module "@tanstack/react-router" {
	interface Register {
		router: ReturnType<typeof getRouter>;
	}
}
