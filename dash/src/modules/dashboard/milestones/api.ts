import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { object, parse } from "valibot";
import { queryKeys } from "@/lib/query-keys.ts";
import { getGuildResource } from "@/modules/dashboard/api.ts";
import type { GetMilestonesResponse } from "@/modules/dashboard/milestones/api-types.ts";
import { type MilestonesRequest, milestonesRequestSchema } from "@/modules/dashboard/milestones/reached-milestones.ts";
import { requiredSnowflake } from "@/utils/schemas.ts";

const getGuildMilestonesInput = object({ guildId: requiredSnowflake, request: milestonesRequestSchema });

const getGuildMilestones = createServerFn()
	.validator((data: { guildId: string; request: MilestonesRequest }) => parse(getGuildMilestonesInput, data))
	.handler(async ({ data: { guildId, request } }) =>
		getGuildResource<GetMilestonesResponse>(guildId, "/milestones", request),
	);

/** A page of the milestones a guild reached: `request` is the query of the route that lists them. */
export function guildMilestonesQueryOptions(guildId: string, request: MilestonesRequest) {
	return queryOptions({
		queryFn: async () => getGuildMilestones({ data: { guildId, request } }),
		queryKey: [...queryKeys.guild(guildId), "milestones", request] as const,
	});
}
