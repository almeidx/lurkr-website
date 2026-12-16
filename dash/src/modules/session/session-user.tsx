import { Await, getRouteApi, rootRouteId } from "@tanstack/react-router";
import { type ReactNode, Suspense, useDeferredValue } from "react";
import type { User } from "@/modules/session/api-types.ts";

const rootRoute = getRouteApi(rootRouteId);

/** Renders with the signed-in user, whom the root route loads (`loadSessionUser`), and with `null` until they are known. */
export function SessionUser({ children }: { readonly children: (user: User | null) => ReactNode }) {
	// Reloading the root route replaces the promise: what the previous one rendered stays until the new one settles
	const user = useDeferredValue(rootRoute.useLoaderData().user);

	return (
		<Suspense fallback={children(null)}>
			<Await promise={user}>{children}</Await>
		</Suspense>
	);
}
