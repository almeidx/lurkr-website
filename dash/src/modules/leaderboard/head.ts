import { pageHead } from "@/lib/head.ts";
import { PUBLIC_URL } from "@/lib/site.ts";
import type { LevelsGuildMetadataResponse } from "@/modules/leaderboard/api-types.ts";
import { LEADERBOARD_ENTRIES_PER_PAGE, LEADERBOARD_MAX_PAGE, leaderboardSearch } from "@/modules/leaderboard/search.ts";

const MAX_WINDOW_TITLE_LENGTH = 60;

/** The head of the page of a leaderboard that does not exist. */
export const LEADERBOARD_NOT_FOUND_HEAD = pageHead({
	description: "This leaderboard could not be found.",
	title: "Leaderboard Not Found",
});

/** The address of a page of the leaderboard of `entry`, for the links of its head. */
function leaderboardUrl(entry: string, page: number) {
	const search = leaderboardSearch(page);

	return new URL(search.page ? `/levels/${entry}?page=${search.page}` : `/levels/${entry}`, PUBLIC_URL).href;
}

/** How a leaderboard's page and its head describe the leaderboard of the guild named `guildName`. */
export function leaderboardDescription(guildName: string) {
	return `View the leveling leaderboard of ${guildName}, including rewards and multipliers!`;
}

function ellipsis(text: string, maxLength: number) {
	return text.length > maxLength ? `${text.slice(0, maxLength - 1)}…` : text;
}

/** The head of a page of a leaderboard, which names its guild when there is `guild` metadata. */
export function leaderboardHead(
	guild: LevelsGuildMetadataResponse | null,
	{ canonicalEntry, indexable, page }: { canonicalEntry: string; indexable: boolean; page: number },
) {
	const titleSuffix = " • Leaderboard";
	const hasPrevious = guild !== null && page !== 1;
	const hasNext =
		guild !== null &&
		page !== LEADERBOARD_MAX_PAGE &&
		guild.approximateLevelsCount > page * LEADERBOARD_ENTRIES_PER_PAGE;

	const { meta } = pageHead(
		guild
			? {
					description: leaderboardDescription(guild.name),
					title: `${ellipsis(guild.name, MAX_WINDOW_TITLE_LENGTH - titleSuffix.length)}${titleSuffix}`,
				}
			: {
					description: "View the leveling leaderboard of a Discord server, including rewards and multipliers!",
					title: "Leaderboard",
				},
	);

	return {
		links: [
			{ href: leaderboardUrl(canonicalEntry, page), rel: "canonical" },
			...(hasPrevious ? [{ href: leaderboardUrl(canonicalEntry, page - 1), rel: "prev" }] : []),
			...(hasNext ? [{ href: leaderboardUrl(canonicalEntry, page + 1), rel: "next" }] : []),
		],
		meta: [...meta, ...(indexable ? [] : [{ content: "noindex", name: "robots" }])],
	};
}
