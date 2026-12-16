import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { integer, minValue, number, optional, parse, pipe } from "valibot";
import { queryKeys } from "@/lib/query-keys.ts";
import { getGuildResource } from "@/modules/dashboard/api.ts";
import type { GuildMemberCountsPage } from "@/modules/dashboard/growth/api-types.ts";
import { type IsoDate, isoDateSchema } from "@/modules/dashboard/growth/growth.ts";
import type { Snowflake } from "@/utils/snowflake.ts";
import { Time } from "@/utils/time.ts";

const pageSchema = pipe(number(), integer(), minValue(1));

const getGuildMemberCounts = createServerFn()
	.validator((data: { guildId: string; page: number; until?: IsoDate | undefined }) => ({
		guildId: data.guildId,
		page: parse(pageSchema, data.page),
		until: parse(optional(isoDateSchema), data.until),
	}))
	.handler(async ({ data: { guildId, page, until } }) =>
		getGuildResource<GuildMemberCountsPage>(guildId, "/member-counts", { page, until }),
	);

/** Every page of a guild's member counts. */
export const guildMemberCountsKey = (guildId: Snowflake) => [...queryKeys.guild(guildId), "member-counts"] as const;

/**
 * A page of the guild's stored member counts, page 1 holding the newest, with the guild's live count on every page.
 * `until` cuts the pages from the days stored on or before it, so a day stored between two page requests cannot shift
 * one page against another.
 */
export function guildMemberCountsQueryOptions(guildId: string, page: number, until?: IsoDate) {
	return queryOptions({
		queryFn: async () => getGuildMemberCounts({ data: { guildId, page, until } }),
		queryKey: [...guildMemberCountsKey(guildId), page, until] as const,
		// The day a new count is stored, `until` moves and these pages are asked for under new keys. Under the same
		// key their days change only when the guild's data does, so they are checked far less often than page 1,
		// where this is left out: an `undefined` would replace the default.
		...(until && { staleTime: Time.Hours }),
	});
}
