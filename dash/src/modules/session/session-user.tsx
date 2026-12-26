import { useQuery } from "@tanstack/react-query";
import { Await, getRouteApi, rootRouteId } from "@tanstack/react-router";
import { type ReactNode, Suspense, useDeferredValue } from "react";
import { currentUserQueryOptions } from "@/modules/session/api.ts";
import { currentSession, type Session, type SettledSession } from "@/modules/session/session-state.ts";

const rootRoute = getRouteApi(rootRouteId);

/** Renders with the session, which the root route loads (`loadSession`), and again whenever the cached user changes. */
export function SessionUser({ children }: SessionUserProps) {
	// Reloading the root route replaces the promise: what the previous one rendered stays until the new one settles
	const loading = useDeferredValue(rootRoute.useLoaderData().session);

	return (
		<Suspense fallback={children({ status: "pending" })}>
			<Await promise={loading}>{(loaded) => <LoadedSession loaded={loaded}>{children}</LoadedSession>}</Await>
		</Suspense>
	);
}

function LoadedSession({ children, loaded }: SessionUserProps & { readonly loaded: SettledSession }) {
	// Disabled, it only follows the cache: the pages that need the user are the ones to fetch it again
	const { data: user } = useQuery({ ...currentUserQueryOptions(), enabled: false });

	return <>{children(currentSession(user, loaded))}</>;
}

interface SessionUserProps {
	readonly children: (session: Session) => ReactNode;
}
