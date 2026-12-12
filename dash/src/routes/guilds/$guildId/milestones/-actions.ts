import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { object, parse } from "valibot";
import { api } from "@/lib/api.ts";
import { queryKeys } from "@/lib/query-keys.ts";
import { requiredSnowflake } from "@/utils/schemas.ts";
import { type GetMilestonesResponse, type MilestonesRequest, milestonesRequestSchema } from "./-reached-milestones.ts";

const getGuildMilestonesInput = object({ guildId: requiredSnowflake, request: milestonesRequestSchema });

const getGuildMilestones = createServerFn()
	.validator((data: { guildId: string; request: MilestonesRequest }) => parse(getGuildMilestonesInput, data))
	.handler(async ({ data: { guildId, request } }) =>
		api.get(`guilds/${guildId}/milestones`, { searchParams: request }).json<GetMilestonesResponse>(),
	);

export function guildMilestonesQueryOptions(guildId: string, request: MilestonesRequest) {
	return queryOptions({
		queryFn: async () => getGuildMilestones({ data: { guildId, request } }),
		queryKey: queryKeys.guildMilestones(guildId, request),
	});
}
