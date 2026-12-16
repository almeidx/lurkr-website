import { Await, getRouteApi } from "@tanstack/react-router";
import { type ReactNode, Suspense, useDeferredValue } from "react";
import type { User } from "@/modules/session/api.ts";

const rootRoute = getRouteApi("__root__");

// The preview is about the signed-in user, whom the root route loads for the navbar
export function SignedInUser({ children }: { readonly children: (user: User | null) => ReactNode }) {
	// As in the navbar: reloading the root route replaces the promise, and the previous user stays until it settles
	const user = useDeferredValue(rootRoute.useLoaderData().user);

	return (
		<Suspense fallback={children(null)}>
			<Await promise={user}>{children}</Await>
		</Suspense>
	);
}
