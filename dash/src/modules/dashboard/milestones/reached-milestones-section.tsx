import { Alert, Button, FieldError, Label, SearchField, Skeleton, type SortDescriptor, Table } from "@heroui/react";
import { linkVariants } from "@heroui/styles";
import { QueryErrorResetBoundary, useQueryErrorResetBoundary, useSuspenseQuery } from "@tanstack/react-query";
import { CatchBoundary, type ErrorComponentProps, Link, useNavigate } from "@tanstack/react-router";
import clsx from "clsx";
import { Suspense, useDeferredValue, useEffect, useState } from "react";
import { ImageWithFallback } from "@/components/image-with-fallback.tsx";
import { useDebouncedValue } from "@/lib/use-debounced-value.ts";
import type { ReachedMilestone } from "@/modules/dashboard/milestones/api-types.ts";
import { guildMilestonesQueryOptions } from "@/modules/dashboard/milestones/api.ts";
import { MilestonePages } from "@/modules/dashboard/milestones/milestone-pages.tsx";
import {
	DEFAULT_ORDER,
	DEFAULT_SORT,
	type MilestoneSort,
	milestonesRequest,
	type MilestonesSearch,
	nextMilestonesSearch,
	parseMilestoneSearch,
	type SortOrder,
	type ValidMilestoneFilter,
} from "@/modules/dashboard/milestones/reached-milestones.ts";
import { Section } from "@/modules/dashboard/section.tsx";
import { defaultUserAvatar, userAvatar } from "@/utils/discord-cdn.ts";
import type { Snowflake } from "@/utils/snowflake.ts";

const linkClassName = linkVariants().base({ className: "underline" });

const SEARCH_DELAY = 300;
const SKELETON_ROWS = [0, 1, 2, 3, 4];

/** The milestones the server reached, a page at a time, as the URL sorts and filters them. */
export function ReachedMilestonesSection({ guildId, search }: ReachedMilestonesSectionProps) {
	// Until the next page arrives, the one on screen stays there
	const shown = useDeferredValue(search);
	const filter = parseMilestoneSearch(shown.q);

	return (
		<Section
			docsPath="/guides/automatically-controlled-member-milestones#seeing-the-reached-milestones"
			name="Reached Milestones"
			tooltip="Every milestone your server reached: the member who joined on it, and when."
		>
			<MilestoneSearch isInvalid={filter.kind === "invalid"} q={search.q ?? ""} />

			{filter.kind === "invalid" ? null : (
				<QueryErrorResetBoundary>
					<CatchBoundary
						errorComponent={MilestonesFailed}
						getResetKey={() => shown}
						onCatch={(error) => console.error("Failed to load the reached milestones", error)}
					>
						<Suspense fallback={<MilestonesSkeleton />}>
							<MilestonesList
								filter={filter}
								guildId={guildId}
								isStale={shown !== search}
								order={search.order ?? DEFAULT_ORDER}
								search={shown}
								sort={search.sort ?? DEFAULT_SORT}
							/>
						</Suspense>
					</CatchBoundary>
				</QueryErrorResetBoundary>
			)}
		</Section>
	);
}

function MilestoneSearch({ isInvalid, q }: { readonly isInvalid: boolean; readonly q: string }) {
	const navigate = useNavigate({ from: "/guilds/$guildId/milestones/" });
	const [text, setText] = useState(q);
	const [syncedQuery, setSyncedQuery] = useState(q);
	const typed = useDebouncedValue(text, SEARCH_DELAY).trim();

	// The URL changed without the box, through the back button or a link: the box shows what the URL holds. A change the
	// box made is the text it last sent, which may already have been typed over.
	if (q !== syncedQuery) {
		setSyncedQuery(q);
		if (q !== typed) setText(q);
	}

	useEffect(() => {
		// Only text that stopped changing: the box may have been set from the URL since it was typed
		if (typed === text.trim() && typed !== q) {
			void navigate({
				// Back undoes a search, not each pause in the typing
				replace: q !== "",
				search: (search) => nextMilestonesSearch(search, { page: 1, q: typed }),
				to: ".",
			});
		}
	}, [navigate, q, text, typed]);

	return (
		<SearchField className="w-full sm:max-w-xs" isInvalid={isInvalid} onChange={setText} value={text}>
			<Label>Search</Label>
			<SearchField.Group>
				<SearchField.SearchIcon />
				<SearchField.Input
					autoComplete="off"
					className="[&::-webkit-search-cancel-button]:hidden"
					inputMode="numeric"
					placeholder="Milestone or user ID"
				/>
				<SearchField.ClearButton />
			</SearchField.Group>
			<FieldError>Enter a milestone, such as 1000, or a user ID.</FieldError>
		</SearchField>
	);
}

function MilestonesList({ filter, guildId, isStale, order, search, sort }: MilestonesListProps) {
	const { data } = useSuspenseQuery(guildMilestonesQueryOptions(guildId, milestonesRequest(search, filter)));
	const page = search.page ?? 1;

	return (
		<div aria-busy={isStale} className={clsx("transition-opacity", isStale && "opacity-60")}>
			{data.total === 0 ? (
				<p className="text-sm text-muted">
					<NoMilestones filter={filter} />
				</p>
			) : data.milestones.length === 0 ? (
				<p className="text-sm text-muted">
					Page {page} is empty.{" "}
					<Link
						className={linkClassName}
						from="/guilds/$guildId/milestones/"
						search={(current) => nextMilestonesSearch(current, { page: 1 })}
						to="."
					>
						Go to the first page
					</Link>
				</p>
			) : (
				<MilestonesTable
					milestones={data.milestones}
					order={order}
					page={page}
					pageCount={data.pageCount}
					sort={sort}
					summary={
						filter.kind === "none"
							? `${data.total.toLocaleString("en")} ${data.total === 1 ? "milestone" : "milestones"}`
							: undefined
					}
				/>
			)}
		</div>
	);
}

function NoMilestones({ filter }: { readonly filter: ValidMilestoneFilter }) {
	switch (filter.kind) {
		case "milestone":
			return `Milestone ${filter.count.toLocaleString("en")} was not reached.`;
		case "member":
			return `The member with the ID ${filter.userId} did not reach a milestone.`;
		case "none":
			return "No milestones were reached yet. Lurkr records one each time the member count reaches a multiple of the interval while the system is on.";
	}
}

const SORT_DIRECTIONS = { asc: "ascending", desc: "descending" } as const;

function MilestonesTable({ milestones, order, page, pageCount, sort, summary }: MilestonesTableProps) {
	const navigate = useNavigate({ from: "/guilds/$guildId/milestones/" });

	function handleSortChange({ column, direction }: SortDescriptor) {
		void navigate({
			search: (search) =>
				nextMilestonesSearch(search, {
					order: direction === "ascending" ? "asc" : "desc",
					page: 1,
					sort: column === "date" ? "date" : "count",
				}),
			to: ".",
		});
	}

	return (
		<Table>
			<Table.ScrollContainer>
				<Table.Content
					aria-label="Reached milestones"
					onSortChange={handleSortChange}
					sortDescriptor={{ column: sort, direction: SORT_DIRECTIONS[order] }}
				>
					<Table.Header>
						<Table.Column allowsSorting className="w-0 max-sm:px-3" id="count" isRowHeader>
							{({ sortDirection }) => (
								<Table.SortableColumnHeader className="gap-2" sortDirection={sortDirection}>
									Milestone
								</Table.SortableColumnHeader>
							)}
						</Table.Column>
						<Table.Column className="max-sm:hidden" id="member">
							Member
						</Table.Column>
						<Table.Column allowsSorting className="w-0 max-sm:px-3" id="date">
							{({ sortDirection }) => (
								<Table.SortableColumnHeader className="gap-2" sortDirection={sortDirection}>
									Reached
								</Table.SortableColumnHeader>
							)}
						</Table.Column>
					</Table.Header>
					<Table.Body>
						{milestones.map((milestone) => (
							<Table.Row id={milestone.count} key={milestone.count}>
								<Table.Cell className="max-sm:px-3">
									<span className="font-medium whitespace-nowrap tabular-nums">
										{milestone.count.toLocaleString("en")}
									</span>
									{/* Narrow, the member goes under the milestone, which leaves the date the room it needs */}
									<MemberName className="mt-1 sm:hidden" milestone={milestone} />
								</Table.Cell>
								<Table.Cell className="max-sm:hidden">
									<div className="flex items-center gap-3">
										<ImageWithFallback
											alt=""
											className="size-8 shrink-0 rounded-full"
											height={32}
											src={
												userAvatar(milestone.userId, milestone.user?.avatar ?? null, { format: "webp", size: 64 }) ??
												defaultUserAvatar(milestone.userId, milestone.user?.discriminator)
											}
											width={32}
										/>
										<MemberName milestone={milestone} />
									</div>
								</Table.Cell>
								<Table.Cell className="max-sm:px-3">
									<ReachedAt date={milestone.date} />
								</Table.Cell>
							</Table.Row>
						))}
					</Table.Body>
				</Table.Content>
			</Table.ScrollContainer>

			{pageCount > 1 ? (
				<Table.Footer>
					<MilestonePages page={page} pageCount={pageCount} summary={summary} />
				</Table.Footer>
			) : summary ? (
				<Table.Footer>
					<p className="text-xs text-muted">{summary}</p>
				</Table.Footer>
			) : null}
		</Table>
	);
}

function MemberName({ className, milestone: { user, userId } }: MemberNameProps) {
	return (
		<div className={clsx("min-w-0 wrap-anywhere", className)}>
			<p>
				<span className="font-medium text-foreground">
					{user ? (user.globalName ?? user.username) : "Unknown user"}
				</span>
				{user?.globalName ? <span className="text-muted"> @{user.username}</span> : null}
			</p>
			<p className="font-mono text-xs whitespace-nowrap text-muted">{userId}</p>
		</div>
	);
}

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });
const timeFormat = new Intl.DateTimeFormat(undefined, { timeStyle: "short" });

function ReachedAt({ date }: { readonly date: string | null }) {
	if (!date) {
		return <span className="whitespace-nowrap text-muted">Not recorded</span>;
	}

	const reached = new Date(date);

	return (
		<time className="sm:whitespace-nowrap" dateTime={date}>
			<span className="whitespace-nowrap">{dateFormat.format(reached)}</span>{" "}
			<span className="whitespace-nowrap">{timeFormat.format(reached)}</span>
		</time>
	);
}

function MilestonesSkeleton() {
	return (
		<div aria-busy className="flex flex-col gap-3">
			{SKELETON_ROWS.map((row) => (
				<Skeleton className="h-12 w-full rounded-xl" key={row} />
			))}
		</div>
	);
}

function MilestonesFailed({ reset }: ErrorComponentProps) {
	const queryErrors = useQueryErrorResetBoundary();

	function retry() {
		queryErrors.reset();
		reset();
	}

	return (
		<Alert role="alert" status="danger">
			<Alert.Indicator />
			<Alert.Content>
				<Alert.Title>The reached milestones could not be loaded</Alert.Title>
				<Alert.Description>
					Your settings above are not affected. Check your connection, then try again.
				</Alert.Description>
				<Button className="mt-2" onPress={retry} size="sm" variant="danger">
					Try again
				</Button>
			</Alert.Content>
		</Alert>
	);
}

interface ReachedMilestonesSectionProps {
	readonly guildId: Snowflake;
	/** The route's search params, as `milestonesSearchSchema` reads them. */
	readonly search: MilestonesSearch;
}

interface MilestonesListProps {
	readonly filter: ValidMilestoneFilter;
	readonly guildId: Snowflake;
	readonly isStale: boolean;
	readonly order: SortOrder;
	readonly search: MilestonesSearch;
	readonly sort: MilestoneSort;
}

interface MilestonesTableProps {
	readonly milestones: ReachedMilestone[];
	readonly order: SortOrder;
	readonly page: number;
	readonly pageCount: number;
	readonly sort: MilestoneSort;
	readonly summary?: string;
}

interface MemberNameProps {
	readonly className?: string;
	readonly milestone: ReachedMilestone;
}
