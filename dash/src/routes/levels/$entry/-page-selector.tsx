import { Pagination } from "@heroui/react";
import { paginationVariants } from "@heroui/styles";
import { Link } from "@tanstack/react-router";
import {
	LEADERBOARD_ENTRIES_PER_PAGE,
	LEADERBOARD_MAX_PAGE,
	leaderboardSearch,
} from "@/routes/levels/$entry/-leaderboard-path.ts";

const pageLinkClassName = paginationVariants().link();

export function PageSelector({ amount, entry, page }: PageSelectorProps) {
	const isPossiblyLastPage = amount < LEADERBOARD_ENTRIES_PER_PAGE;

	let pages: [number, number, number];

	if (page === 1) {
		pages = [1, 2, 3];
	} else if (page === LEADERBOARD_MAX_PAGE) {
		pages = [page - 2, page - 1, page];
	} else {
		pages = [page - 1, page, page + 1];
	}

	return (
		<Pagination className="justify-center">
			<Pagination.Content className="self-center">
				{pages.map((num) => {
					const isDisabled = isPossiblyLastPage && num > page;
					const isActive = page === num;

					return (
						<Pagination.Item key={`${page}-${num}`}>
							{isDisabled ? (
								<span aria-disabled="true" className={pageLinkClassName}>
									{num}
								</span>
							) : (
								// The pages stay links, which `Pagination.Link` (a button) is not, so that crawlers can follow them
								<Link
									activeOptions={{ explicitUndefined: true }}
									className={pageLinkClassName}
									data-active={isActive ? "true" : undefined}
									params={{ entry }}
									search={leaderboardSearch(num)}
									to="/levels/$entry"
								>
									{num}
								</Link>
							)}
						</Pagination.Item>
					);
				})}
			</Pagination.Content>
		</Pagination>
	);
}

interface PageSelectorProps {
	readonly amount: number;
	readonly entry: string;
	readonly page: number;
}
