import { Alert, Button, FieldError, Label, SearchField, Skeleton, type SortDescriptor, Table } from "@heroui/react";
import { linkVariants } from "@heroui/styles";
import { QueryErrorResetBoundary, useQueryErrorResetBoundary, useSuspenseQuery } from "@tanstack/react-query";
import { CatchBoundary, type ErrorComponentProps, getRouteApi, Link, useHydrated } from "@tanstack/react-router";
import clsx from "clsx";
import { Suspense, useDeferredValue, useEffect, useState } from "react";
import { Section } from "@/components/dashboard/Section.tsx";
import { ImageWithFallback } from "@/components/ImageWithFallback.tsx";
import { defaultUserAvatar, type Snowflake, userAvatar } from "@/utils/discord-cdn.ts";
import { useDebouncedValue } from "@/utils/use-debounced-value.ts";
import { guildMilestonesQueryOptions } from "./-actions.ts";
import { MilestonePages } from "./-milestone-pages.tsx";
import {
	DEFAULT_ORDER,
	DEFAULT_SORT,
	milestonesRequest,
	type MilestonesSearch,
	nextMilestonesSearch,
	parseMilestoneSearch,
	type ReachedMilestone,
	type ValidMilestoneFilter,
} from "./-reached-milestones.ts";

const route = getRouteApi("/guilds/$guildId/milestones/");

const linkClassName = linkVariants().base({ className: "underline" });

const SEARCH_DELAY = 300;
const SKELETON_ROWS = [0, 1, 2, 3, 4];

/** The milestones the server reached, a page at a time, as the URL sorts and filters them. */
export function ReachedMilestones({ guildId }: { readonly guildId: Snowflake }) {
	const search = route.useSearch();
	// Until the next page arrives, the one on screen stays there
	const shown = useDeferredValue(search);
	const filter = parseMilestoneSearch(shown.q);

	return (
		<Section
			docsPath="/guides/automatically-controlled-member-milestones#seeing-the-reached-milestones"
			name="Reached Milestones"
			tooltip="Every milestone your server reached: the member who joined on it, and when."
		>
			<MilestoneSearch isInvalid={filter.kind === "invalid"} />

			{filter.kind === "invalid" ? null : (
				<QueryErrorResetBoundary>
					<CatchBoundary
						errorComponent={MilestonesFailed}
						getResetKey={() => shown}
						onCatch={(error) => console.error("Failed to load the reached milestones", error)}
					>
						<Suspense fallback={<MilestonesSkeleton />}>
							<MilestonesList filter={filter} guildId={guildId} isStale={shown !== search} search={shown} />
						</Suspense>
					</CatchBoundary>
				</QueryErrorResetBoundary>
			)}
		</Section>
	);
}

function MilestoneSearch({ isInvalid }: { readonly isInvalid: boolean }) {
	const { q = "" } = route.useSearch();
	const navigate = route.useNavigate();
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

function MilestonesList({ filter, guildId, isStale, search }: MilestonesListProps) {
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
					page={page}
					pageCount={data.pageCount}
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

function MilestonesTable({ milestones, page, pageCount, summary }: MilestonesTableProps) {
	const { order = DEFAULT_ORDER, sort = DEFAULT_SORT } = route.useSearch();
	const navigate = route.useNavigate();
	const hydrated = useHydrated();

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
									<ReachedAt date={milestone.date} hydrated={hydrated} />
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

// The page the server renders can know neither the reader's locale nor their time zone. It shows UTC, and the browser
// shows its own once it has taken over.
const serverDate = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });
const serverTime = new Intl.DateTimeFormat("en", {
	hour: "numeric",
	minute: "2-digit",
	timeZone: "UTC",
	timeZoneName: "short",
});
const localDate = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });
const localTime = new Intl.DateTimeFormat(undefined, { timeStyle: "short" });

function ReachedAt({ date, hydrated }: { readonly date: string | null; readonly hydrated: boolean }) {
	if (!date) {
		return <span className="whitespace-nowrap text-muted">Not recorded</span>;
	}

	const reached = new Date(date);

	return (
		<time className="sm:whitespace-nowrap" dateTime={date}>
			<span className="whitespace-nowrap">{(hydrated ? localDate : serverDate).format(reached)}</span>{" "}
			<span className="whitespace-nowrap">{(hydrated ? localTime : serverTime).format(reached)}</span>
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

interface MilestonesListProps {
	readonly filter: ValidMilestoneFilter;
	readonly guildId: Snowflake;
	readonly isStale: boolean;
	readonly search: MilestonesSearch;
}

interface MilestonesTableProps {
	readonly milestones: ReachedMilestone[];
	readonly page: number;
	readonly pageCount: number;
	readonly summary?: string;
}

interface MemberNameProps {
	readonly className?: string;
	readonly milestone: ReachedMilestone;
}
