import { queryOptions } from "@tanstack/react-query";
import { isHTTPError } from "ky";
import { api } from "@/lib/api.ts";
import { queryKeys } from "@/lib/query-keys.ts";

/**
 * Whether `vanity` is free to take, asked from the browser as it is typed. The API refusing to answer reads as taken.
 * It is keyed under the leaderboards, which vanities name: what takes or frees one invalidates them.
 */
export function vanityAvailabilityQueryOptions(vanity: string) {
	return queryOptions({
		queryFn: async ({ signal }) => {
			try {
				const { available } = await api
					.get("vanity/check", { searchParams: { vanity }, signal })
					.json<{ available: boolean }>();
				return available;
			} catch (error) {
				if (!isHTTPError(error)) {
					throw error;
				}

				return false;
			}
		},
		// A vanity has no hyphen, so this is not the key of a leaderboard
		queryKey: [...queryKeys.levels(), "vanity-available", vanity] as const,
	});
}
