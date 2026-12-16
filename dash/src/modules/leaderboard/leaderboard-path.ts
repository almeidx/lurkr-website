import { object } from "valibot";
import { searchPage } from "@/utils/search-params.ts";

export const LEADERBOARD_ENTRIES_PER_PAGE = 100;
export const LEADERBOARD_MAX_PAGE = 100;

/** The search params of a leaderboard: its page, which is the first one when it is missing or invalid. */
export const leaderboardSearchSchema = object({ page: searchPage(LEADERBOARD_MAX_PAGE) });

/** The search params of a leaderboard's page, leaving the first one out of the URL. */
export function leaderboardSearch(page: number): { page?: number } {
	return { page: page === 1 ? undefined : page };
}

export function leaderboardPath(entry: string, page: number) {
	return page === 1 ? `/levels/${entry}` : `/levels/${entry}?page=${page}`;
}
