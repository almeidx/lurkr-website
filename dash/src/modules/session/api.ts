import { type QueryClient, queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { api, signedInOrNull } from "@/lib/api.ts";
import { queryKeys } from "@/lib/query-keys.ts";
import { clearToken } from "@/lib/token-cookie.ts";
import type { User, UserGuild } from "@/modules/session/api-types.ts";

const getCurrentUser = createServerFn().handler(async () => signedInOrNull(api.get("users/@me").json<User>()));

const getUserGuilds = createServerFn()
	.validator((filter?: UserGuildsFilter) => filter)
	.handler(async ({ data: searchParams }) =>
		signedInOrNull(api.get("users/@me/guilds", { searchParams }).json<UserGuild[]>()),
	);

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
		queryFn: async () => getUserGuilds({ data: ADMIN_GUILDS_FILTER }),
		queryKey: [...userGuildsKey(), "admin"] as const,
	});
}

/**
 * The `user` of the root route's loader data: the signed-in user, not waited for. `SessionUser` renders with it and
 * `requireSignIn` reads it, so the navbar and the guards ask the API for the user once, with the query the pages read.
 *
 * The navbar is on every page, where a failure could only be caught by the root route and would replace the whole site
 * with it: an API failure resolves to `null`, the signed-out state, instead.
 */
export async function loadSessionUser(queryClient: QueryClient): Promise<User | null> {
	return queryClient.query(currentUserQueryOptions()).catch((error: unknown) => {
		console.error("Failed to fetch the current user", error);
		return null;
	});
}

/** Sets a field of the cached user to what a write saved. */
export function setCurrentUser(queryClient: QueryClient, saved: Partial<User>) {
	queryClient.setQueryData(currentUserQueryOptions().queryKey, (user) => (user ? { ...user, ...saved } : user));
}

interface UserGuildsFilter {
	readonly botIn?: boolean;
	readonly isAdmin?: boolean;
}
