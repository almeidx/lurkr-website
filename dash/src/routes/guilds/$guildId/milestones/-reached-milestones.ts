import {
	fallback,
	type InferOutput,
	maxValue,
	minValue,
	number,
	object,
	optional,
	parse,
	picklist,
	pipe,
	safeInteger,
	string,
	transform,
	trim,
	union,
} from "valibot";
import { MAX_MILESTONE } from "@/lib/guild-config.ts";
import type { Snowflake } from "@/utils/discord-cdn.ts";
import { SNOWFLAKE_REGEX } from "@/utils/is-snowflake.ts";
import { requiredSnowflake } from "@/utils/schemas.ts";
import { searchPage } from "@/utils/search-params.ts";

const MILESTONE_SORTS = ["count", "date"] as const;
const SORT_ORDERS = ["asc", "desc"] as const;
export const DEFAULT_SORT = "count";
export const DEFAULT_ORDER = "desc";

export type MilestoneSort = (typeof MILESTONE_SORTS)[number];
export type SortOrder = (typeof SORT_ORDERS)[number];

function searchOption<const Option extends string>(options: readonly Option[], byDefault: Option) {
	return fallback(
		optional(
			pipe(
				picklist(options),
				transform((option) => (option === byDefault ? undefined : option)),
			),
		),
		// oxlint-disable-next-line unicorn/no-useless-undefined -- `fallback` needs the value an invalid option reads as
		undefined,
	);
}

const searchText = fallback(
	optional(
		pipe(
			// The router reads `?q=4200` as a number. A user ID is past the safe integers, and only a string holds it whole.
			union([string(), pipe(number(), safeInteger(), transform(String))]),
			trim(),
			transform((text) => text || undefined),
		),
	),
	// oxlint-disable-next-line unicorn/no-useless-undefined -- `fallback` needs the value an invalid search reads as
	undefined,
);

/**
 * The search params of the list of reached milestones. Each one that is missing, invalid or the default reads as
 * `undefined` and is left out of the URL.
 */
export const milestonesSearchSchema = object({
	order: searchOption(SORT_ORDERS, DEFAULT_ORDER),
	// Every page holds at least one milestone, so there are never more pages than milestones
	page: searchPage(MAX_MILESTONE),
	q: searchText,
	sort: searchOption(MILESTONE_SORTS, DEFAULT_SORT),
});

export type MilestonesSearch = InferOutput<typeof milestonesSearchSchema>;

/** `search` with `changes`, in the form the URL holds it. */
export function nextMilestonesSearch(
	search: MilestonesSearch,
	changes: { readonly order?: SortOrder; readonly page?: number; readonly q?: string; readonly sort?: MilestoneSort },
): MilestonesSearch {
	return parse(milestonesSearchSchema, { ...search, ...changes });
}

export type MilestoneFilter =
	| { readonly kind: "none" }
	| { readonly kind: "milestone"; readonly count: number }
	| { readonly kind: "member"; readonly userId: Snowflake }
	| { readonly kind: "invalid" };

export type ValidMilestoneFilter = Exclude<MilestoneFilter, { kind: "invalid" }>;

// Digits, or digits grouped by commas as the list shows a milestone
const WHOLE_NUMBER = /^(?:\d+|\d{1,3}(?:,\d{3})+)$/;

/** Reads the search box: a member's user ID, or a milestone from 1 to the highest a server can reach. */
export function parseMilestoneSearch(text: string | undefined): MilestoneFilter {
	const query = text?.trim() ?? "";

	if (!query) {
		return { kind: "none" };
	}

	if (SNOWFLAKE_REGEX.test(query)) {
		return { kind: "member", userId: query };
	}

	if (WHOLE_NUMBER.test(query)) {
		const count = Number(query.replaceAll(",", ""));

		if (count >= 1 && count <= MAX_MILESTONE) {
			return { count, kind: "milestone" };
		}
	}

	return { kind: "invalid" };
}

/**
 * The query of `GET /guilds/:guildId/milestones`. The server function checks it again: what reaches a server function is
 * whatever the browser sent.
 */
export const milestonesRequestSchema = object({
	count: optional(pipe(number(), safeInteger(), minValue(1), maxValue(MAX_MILESTONE))),
	order: picklist(SORT_ORDERS),
	page: pipe(number(), safeInteger(), minValue(1)),
	sort: picklist(MILESTONE_SORTS),
	userId: optional(requiredSnowflake),
});

export type MilestonesRequest = InferOutput<typeof milestonesRequestSchema>;

export function milestonesRequest(search: MilestonesSearch, filter: ValidMilestoneFilter): MilestonesRequest {
	const request = {
		order: search.order ?? DEFAULT_ORDER,
		page: search.page ?? 1,
		sort: search.sort ?? DEFAULT_SORT,
	};

	switch (filter.kind) {
		case "milestone":
			return { ...request, count: filter.count };
		case "member":
			return { ...request, userId: filter.userId };
		case "none":
			return request;
	}
}

export interface GetMilestonesResponse {
	milestones: ReachedMilestone[];
	/** 0 when no milestone matches. */
	pageCount: number;
	/** The milestones that match, across every page. */
	total: number;
}

export interface ReachedMilestone {
	/** The member count that was reached. */
	count: number;
	/** `null` for a milestone reached before Lurkr recorded dates. */
	date: string | null;
	/** `null` when Discord does not know the user. */
	user: MilestoneUser | null;
	/** The member who joined on the milestone. */
	userId: Snowflake;
}

export interface MilestoneUser {
	avatar: string | null;
	discriminator: string;
	globalName: string | null;
	username: string;
}
