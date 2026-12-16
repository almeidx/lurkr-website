import { queryOptions } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys.ts";
import { getCurrentUser, getUserGuilds } from "@/modules/session/api.ts";

/** The signed-in user, or `null` when the token is missing or expired. */
export function currentUserQueryOptions() {
	return queryOptions({
		queryFn: async () => getCurrentUser(),
		queryKey: queryKeys.currentUser(),
	});
}

/**
 * The signed-in user's servers, with whether Lurkr is in each, or `null` when the token is missing or expired. The list
 * of servers and the dashboard's server picker share it. Discord is slow to answer it, so nothing that can show without
 * it should wait for it.
 */
export function userGuildsQueryOptions() {
	return queryOptions({
		queryFn: async () => getUserGuilds(),
		queryKey: queryKeys.userGuilds(),
	});
}
