import { DisclosureGroup, Skeleton } from "@heroui/react";
import { useHydrated } from "@tanstack/react-router";
import { useDeferredValue } from "react";
import { LeaderboardTableRow } from "@/routes/levels/$entry/-02-leaderboard-table-row.tsx";
import type { GetLevelsResponse } from "@/routes/levels/$entry/-leaderboard-types.ts";
import type { Snowflake } from "@/utils/discord-cdn.ts";

const GRID_CLASS_NAME =
	"grid grid-cols-[3.5rem_minmax(0,1fr)_3.5rem] gap-x-2 gap-y-4 xs:grid-cols-[3.5rem_minmax(0,1fr)_4rem_3.5rem] sm:grid-cols-[3.5rem_minmax(0,1fr)_4rem_4rem_3.5rem]";

export function LeaderboardTable({ data, guildId, isManager, xpCurve }: LeaderboardTableProps) {
	// The rows' details are collapsed until asked for, so the server leaves them out: a hundred of them are most of what
	// a page costs it to render. The browser adds them once the page is interactive, without holding that up.
	const showDetails = useDeferredValue(useHydrated());

	return (
		// The rows are one group: opening a member's details closes the ones that were open
		<DisclosureGroup className={GRID_CLASS_NAME}>
			<ColumnHeadings />

			{data.map((row) => (
				<LeaderboardTableRow
					guildId={guildId}
					isManager={isManager}
					key={row.userId}
					row={row}
					showDetails={showDetails}
					xpCurve={xpCurve}
				/>
			))}
		</DisclosureGroup>
	);
}

const SKELETON_ROWS = 10;

export function LeaderboardTableSkeleton() {
	return (
		<div className={GRID_CLASS_NAME}>
			<ColumnHeadings />

			{Array.from({ length: SKELETON_ROWS }, (_, index) => (
				// oxlint-disable-next-line react/no-array-index-key -- a fixed list of placeholders
				<Skeleton className="col-span-full h-12 rounded-2xl" key={index} />
			))}
		</div>
	);
}

function ColumnHeadings() {
	return (
		// Beside the sidebar, the column headings sit on the line of its first card's title
		<div className="col-span-full grid grid-cols-subgrid px-2 text-sm lg:mt-4 lg:h-8 lg:items-center">
			<div className="text-center">Rank</div>
			<div>User</div>
			<div className="hidden text-center xs:block">Msgs</div>
			<div className="hidden text-center sm:block">Exp</div>
			<div className="text-center">Level</div>
		</div>
	);
}

interface LeaderboardTableProps {
	readonly data: GetLevelsResponse["levels"];
	readonly guildId: Snowflake;
	readonly isManager: boolean;
	readonly xpCurve: GetLevelsResponse["xpCurve"];
}
