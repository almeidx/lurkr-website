import { queryOptions } from "@tanstack/react-query";
import { isHTTPError } from "ky";
import { api } from "@/lib/api.ts";

/**
 * Whether `vanity` is free to take, asked from the browser as it is typed. The API refusing to answer reads as taken.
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
		queryKey: ["vanity", vanity] as const,
	});
}
