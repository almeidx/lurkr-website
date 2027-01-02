import { queryOptions } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys.ts";
import { getGuildResource } from "@/modules/dashboard/api.ts";
import type { GetMilestonesResponse } from "@/modules/dashboard/milestones/api-types.ts";
import type { MilestonesRequest } from "@/modules/dashboard/milestones/reached-milestones.ts";

/** A page of the milestones a guild reached: `request` is the query of the route that lists them. */
export function guildMilestonesQueryOptions(guildId: string, request: MilestonesRequest) {
	return queryOptions({
		queryFn: async () => getGuildResource<GetMilestonesResponse>(guildId, "/milestones", { ...request }),
		queryKey: [...queryKeys.guild(guildId), "milestones", request] as const,
	});
}
