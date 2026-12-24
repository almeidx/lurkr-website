import type { User } from "@/modules/session/api-types.ts";

/** What asking the API for the signed-in user came to. `unknown` is a failure: the visitor may well be signed in. */
export type SettledSession =
	| { readonly status: "signedIn"; readonly user: User }
	| { readonly status: "signedOut" }
	| { readonly status: "unknown" };

export type Session = SettledSession | { readonly status: "pending" };

/** The session as an answer of `currentUserQueryOptions` has it. */
export function sessionFromUser(user: User | null): SettledSession {
	return user ? { status: "signedIn", user } : { status: "signedOut" };
}

/**
 * The session now: the cached user, or `loaded`, what the root route's request came to, while the cache has no answer.
 */
export function currentSession(cachedUser: User | null | undefined, loaded: SettledSession): SettledSession {
	return cachedUser === undefined ? loaded : sessionFromUser(cachedUser);
}
