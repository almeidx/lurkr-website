import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { isHTTPError } from "ky";
import { api } from "@/lib/api.ts";
import { queryKeys } from "@/lib/query-keys.ts";
import type { PremiumTier } from "@/modules/session/api-types.ts";
import { Time } from "@/utils/time.ts";

const getCurrentPlan = createServerFn().handler(async () => {
	try {
		return await api.get("users/@me/premium").json<{ plan: PremiumTier }>();
	} catch (error) {
		if (!isHTTPError(error) || error.response.status !== 401) {
			console.error("Failed to load the current premium plan", error);
		}

		return null;
	}
});

/** The signed-in user's plan, or `null` without a user or when it failed to load. */
export function currentPlanQueryOptions() {
	return queryOptions({
		queryFn: async () => getCurrentPlan(),
		queryKey: [...queryKeys.currentUser(), "premium"] as const,
		staleTime: 2 * Time.Minutes,
	});
}
