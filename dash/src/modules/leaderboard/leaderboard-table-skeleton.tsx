import { Skeleton } from "@heroui/react";

export const LEADERBOARD_GRID_CLASS_NAME =
	"grid grid-cols-[3.5rem_minmax(0,1fr)_3.5rem] gap-x-2 gap-y-4 xs:grid-cols-[3.5rem_minmax(0,1fr)_4rem_3.5rem] sm:grid-cols-[3.5rem_minmax(0,1fr)_4rem_4rem_3.5rem]";

// A page has up to a hundred: enough to fill a tall screen
const SKELETON_ROWS = 20;

export function LeaderboardTableSkeleton() {
	return (
		<div className={LEADERBOARD_GRID_CLASS_NAME}>
			<ColumnHeadings />

			{Array.from({ length: SKELETON_ROWS }, (_, index) => (
				// oxlint-disable-next-line react/no-array-index-key -- a fixed list of placeholders
				<Skeleton className="col-span-full h-12 rounded-2xl" key={index} />
			))}
		</div>
	);
}

export function ColumnHeadings() {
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
