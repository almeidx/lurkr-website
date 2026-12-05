import { Pagination } from "@heroui/react";
import { paginationVariants } from "@heroui/styles";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import {
	LEADERBOARD_ENTRIES_PER_PAGE,
	LEADERBOARD_MAX_PAGE,
	leaderboardSearch,
} from "@/routes/levels/$entry/-leaderboard-path.ts";

// `Pagination.Link`, `.Previous` and `.Next` are buttons, which crawlers do not follow and which cannot be opened in a
// new tab, so the pages are router links with their classes. A disabled previous or next has nowhere to go, and stays
// HeroUI's button.
const slots = paginationVariants();
const pageLinkClassName = slots.link();
const navLinkClassName = slots.link({ className: "pagination__link--nav" });

const previousLabel = (
	<>
		<Pagination.PreviousIcon />
		<span className="max-sm:sr-only">Previous</span>
	</>
);

const nextLabel = (
	<>
		<span className="max-sm:sr-only">Next</span>
		<Pagination.NextIcon />
	</>
);

const WIDE_SIBLINGS = 2;
const NARROW_SIBLINGS = 1;

export function PageSelector({ amount, entry, page }: PageSelectorProps) {
	// The API does not return the size of a leaderboard: only a full page tells that there is another one
	const hasNextPage = page < LEADERBOARD_MAX_PAGE && amount >= LEADERBOARD_ENTRIES_PER_PAGE;

	const wide = visiblePages(page, hasNextPage, WIDE_SIBLINGS);
	const narrow = visiblePages(page, hasNextPage, NARROW_SIBLINGS);
	// Both lists put the ellipsis right after page 1
	const items = [...new Set([...wide, ...narrow])].sort(
		(a, b) => (a === "ellipsis" ? 1.5 : a) - (b === "ellipsis" ? 1.5 : b),
	);

	return (
		<Pagination aria-label="Leaderboard pages" className="justify-center">
			<Pagination.Content className="self-center">
				<Pagination.Item>
					{page > 1 ? (
						<PageLink className={navLinkClassName} entry={entry} page={page - 1}>
							{previousLabel}
						</PageLink>
					) : (
						<Pagination.Previous isDisabled>{previousLabel}</Pagination.Previous>
					)}
				</Pagination.Item>

				{items.map((item) => {
					const className = narrow.includes(item) ? (wide.includes(item) ? undefined : "sm:hidden") : "max-sm:hidden";

					return (
						<Pagination.Item className={className} key={item}>
							{item === "ellipsis" ? (
								<Pagination.Ellipsis />
							) : (
								<PageLink className={pageLinkClassName} entry={entry} page={item}>
									{item}
								</PageLink>
							)}
						</Pagination.Item>
					);
				})}

				<Pagination.Item>
					{hasNextPage ? (
						<PageLink className={navLinkClassName} entry={entry} page={page + 1}>
							{nextLabel}
						</PageLink>
					) : (
						<Pagination.Next isDisabled>{nextLabel}</Pagination.Next>
					)}
				</Pagination.Item>
			</Pagination.Content>
		</Pagination>
	);
}

function PageLink({ children, className, entry, page }: PageLinkProps) {
	return (
		<Link
			activeOptions={{ exact: true }}
			activeProps={{ "data-active": "true" }}
			className={className}
			params={{ entry }}
			search={leaderboardSearch(page)}
			to="/levels/$entry"
		>
			{children}
		</Link>
	);
}

function visiblePages(page: number, hasNextPage: boolean, siblings: number) {
	const start = Math.max(1, page - siblings);
	const pages: (number | "ellipsis")[] = [];

	if (start > 1) {
		pages.push(1);
	}

	if (start > 3) {
		pages.push("ellipsis");
	} else if (start === 3) {
		pages.push(2);
	}

	for (let num = start; num <= page; num++) {
		pages.push(num);
	}

	if (hasNextPage) {
		pages.push(page + 1);
	}

	return pages;
}

interface PageSelectorProps {
	readonly amount: number;
	readonly entry: string;
	readonly page: number;
}

interface PageLinkProps {
	readonly children: ReactNode;
	readonly className: string;
	readonly entry: string;
	readonly page: number;
}
