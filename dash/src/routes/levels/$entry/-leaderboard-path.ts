export const LEADERBOARD_ENTRIES_PER_PAGE = 100;
export const LEADERBOARD_MAX_PAGE = 100;

export function leaderboardSearch(page: number): { page?: number } {
	return { page: page === 1 ? undefined : page };
}

export function leaderboardPath(entry: string, page: number) {
	return page === 1 ? `/levels/${entry}` : `/levels/${entry}?page=${page}`;
}
