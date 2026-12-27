import { type QueryClient, queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { api, signedInOrNull } from "@/lib/api.ts";
import { queryKeys } from "@/lib/query-keys.ts";
import { clearToken } from "@/lib/token-cookie.ts";
import type { User, UserGuild } from "@/modules/session/api-types.ts";
import { sessionFromUser, type SettledSession } from "@/modules/session/session-state.ts";

// A server function, for `api` to clear a token the API calls malformed: only the server can.
const getCurrentUser = createServerFn().handler(async () => signedInOrNull(api.get("users/@me").json<User>()));

async function getUserGuilds(filter?: UserGuildsFilter) {
	return signedInOrNull(api.get("users/@me/guilds", { searchParams: { ...filter } }).json<UserGuild[]>());
}

export const logout = createServerFn({ method: "POST" }).handler(() => {
	clearToken();
});

/** The signed-in user, or `null` when the token is missing or expired. */
export function currentUserQueryOptions() {
	return queryOptions({
		queryFn: async () => getCurrentUser(),
		queryKey: queryKeys.currentUser(),
	});
}

/** Every list of the signed-in user's servers. */
export const userGuildsKey = () => [...queryKeys.currentUser(), "guilds"] as const;

/**
 * The signed-in user's servers, with whether Lurkr is in each, or `null` when the token is missing or expired. The list
 * of servers and the dashboard's server picker share it. Discord is slow to answer it, so nothing that can show without
 * it should wait for it.
 */
export function userGuildsQueryOptions() {
	return queryOptions({
		queryFn: async () => getUserGuilds(),
		queryKey: userGuildsKey(),
	});
}

const ADMIN_GUILDS_FILTER: UserGuildsFilter = { botIn: true, isAdmin: true };

/**
 * The servers with Lurkr in them that the user administers, or `null` when the token is missing or expired: the ones a
 * premium guild or an API key can be given to.
 */
export function userAdminGuildsQueryOptions() {
	return queryOptions({
		queryFn: async () => getUserGuilds(ADMIN_GUILDS_FILTER),
		queryKey: [...userGuildsKey(), "admin"] as const,
	});
}

/**
 * The `session` of the root route's loader data, not waited for: the first request for the user, with the query the
 * pages read, so the navbar, the guards and the pages ask the API once. From then on the query's cached user is the
 * session (`currentSession`): this one only stands in while the cache has none, as after a failure, which is not
 * streamed to the browser.
 *
 * The navbar is on every page, where a failure could only be caught by the root route and would replace the whole site
 * with it: an API failure resolves to `unknown` instead.
 */
export async function loadSession(queryClient: QueryClient): Promise<SettledSession> {
	try {
		return sessionFromUser(await queryClient.query(currentUserQueryOptions()));
	} catch (error) {
		console.error("Failed to fetch the current user", error);
		return { status: "unknown" };
	}
}

/** Sets a field of the cached user to what a write saved. */
export function setCurrentUser(queryClient: QueryClient, saved: Partial<User>) {
	queryClient.setQueryData(currentUserQueryOptions().queryKey, (user) => (user ? { ...user, ...saved } : user));
}

interface UserGuildsFilter {
	readonly botIn?: boolean;
	readonly isAdmin?: boolean;
}
