import { DisclosureGroup } from "@heroui/react";
import { useHydrated } from "@tanstack/react-router";
import { type ReactNode, useDeferredValue } from "react";
import type { Level } from "@/modules/leaderboard/api-types.ts";
import { LeaderboardTableRow } from "@/modules/leaderboard/leaderboard-table-row.tsx";
import { ColumnHeadings, LEADERBOARD_GRID_CLASS_NAME } from "@/modules/leaderboard/leaderboard-table-skeleton.tsx";

export function LeaderboardTable({ data, renderAdminActions }: LeaderboardTableProps) {
	// The rows' details are collapsed until asked for, so the server leaves them out: a hundred of them are most of what
	// a page costs it to render. The browser adds them once the page is interactive, without holding that up.
	const showDetails = useDeferredValue(useHydrated());

	return (
		// The rows are one group: opening a member's details closes the ones that were open
		<DisclosureGroup className={LEADERBOARD_GRID_CLASS_NAME}>
			<ColumnHeadings />

			{data.map((row) => (
				<LeaderboardTableRow
					key={row.userId}
					renderAdminActions={renderAdminActions}
					row={row}
					showDetails={showDetails}
				/>
			))}
		</DisclosureGroup>
	);
}

interface LeaderboardTableProps {
	readonly data: Level[];
	/** What a manager of the server can do to a member, shown in the member's details. Left out for anyone else. */
	readonly renderAdminActions: ((member: Level) => ReactNode) | undefined;
}
