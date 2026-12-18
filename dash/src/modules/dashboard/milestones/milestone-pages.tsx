import { Pagination } from "@heroui/react";
import { paginationVariants } from "@heroui/styles";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { nextMilestonesSearch } from "@/modules/dashboard/milestones/reached-milestones.ts";

// The pages are router links, as on the leaderboard: they can be opened in a new tab, and the back button undoes them
const slots = paginationVariants();
// The current page stands out on the grey of the table's footer as the rows do
const pageLinkClassName = slots.link({ className: "data-[active=true]:[--pagination-link-bg:var(--surface)]" });
const navLinkClassName = slots.link({ className: "pagination__link--nav" });

const WIDE_SIBLINGS = 1;
const NARROW_SIBLINGS = 0;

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

/** Links to the pages of the list, keeping its sort and search. */
export function MilestonePages({ page, pageCount, summary }: MilestonePagesProps) {
	return (
		<Pagination aria-label="Milestone pages" size="sm">
			<Pagination.Summary>{summary}</Pagination.Summary>

			<Pagination.Content>
				<Pagination.Item>
					{page > 1 ? (
						<PageLink className={navLinkClassName} page={page - 1}>
							{previousLabel}
						</PageLink>
					) : (
						<Pagination.Previous isDisabled>{previousLabel}</Pagination.Previous>
					)}
				</Pagination.Item>

				<PageItems className="max-sm:hidden" items={pageItems(page, pageCount, WIDE_SIBLINGS)} />
				<PageItems className="sm:hidden" items={pageItems(page, pageCount, NARROW_SIBLINGS)} />

				<Pagination.Item>
					{page < pageCount ? (
						<PageLink className={navLinkClassName} page={page + 1}>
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

function PageItems({ className, items }: { readonly className: string; readonly items: PageItem[] }) {
	return items.map((item) => (
		<Pagination.Item className={className} key={item}>
			{typeof item === "number" ? (
				<PageLink className={pageLinkClassName} page={item}>
					{item}
				</PageLink>
			) : (
				<Pagination.Ellipsis />
			)}
		</Pagination.Item>
	));
}

function PageLink({ children, className, page }: PageLinkProps) {
	return (
		<Link
			activeOptions={{ exact: true, includeSearch: true }}
			activeProps={{ "data-active": "true" }}
			className={className}
			from="/guilds/$guildId/milestones/"
			search={(search) => nextMilestonesSearch(search, { page })}
			to="."
		>
			{children}
		</Link>
	);
}

type PageItem = number | "gap-after-first" | "gap-before-last";

function pageItems(page: number, pageCount: number, siblings: number): PageItem[] {
	const start = Math.max(1, page - siblings);
	const end = Math.min(pageCount, page + siblings);
	const items: PageItem[] = [];

	if (start > 1) items.push(1);
	// A gap of one page is that page
	if (start === 3) items.push(2);
	else if (start > 3) items.push("gap-after-first");

	for (let num = start; num <= end; num++) {
		items.push(num);
	}

	if (end === pageCount - 2) items.push(pageCount - 1);
	else if (end < pageCount - 2) items.push("gap-before-last");
	if (end < pageCount) items.push(pageCount);

	return items;
}

interface MilestonePagesProps {
	readonly page: number;
	readonly pageCount: number;
	readonly summary: ReactNode;
}

interface PageLinkProps {
	readonly children: ReactNode;
	readonly className: string;
	readonly page: number;
}
