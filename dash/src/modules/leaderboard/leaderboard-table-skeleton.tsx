import { Skeleton } from "@heroui/react";

export const LEADERBOARD_GRID_CLASS_NAME =
	"grid grid-cols-[3.5rem_minmax(0,1fr)_3.5rem] gap-x-2 gap-y-1 rounded-3xl bg-surface p-2 xs:grid-cols-[3.5rem_minmax(0,1fr)_5.5rem_3.5rem] sm:grid-cols-[3.5rem_minmax(0,1fr)_5.5rem_4.5rem_3.5rem]";

const SKELETON_ROWS = 10;

export function LeaderboardTableSkeleton() {
	return (
		<div className={LEADERBOARD_GRID_CLASS_NAME}>
			<ColumnHeadings />

			{Array.from({ length: SKELETON_ROWS }, (_, index) => (
				// oxlint-disable-next-line react/no-array-index-key -- a fixed list of placeholders
				<Skeleton className="col-span-full h-13 rounded-2xl" key={index} />
			))}
		</div>
	);
}

export function ColumnHeadings() {
	return (
		<div className="col-span-full grid grid-cols-subgrid px-2 py-2 text-sm font-bold">
			<div className="text-center">Rank</div>
			<div>Member</div>
			<div className="hidden text-center xs:block">Messages</div>
			<div className="hidden text-center sm:block">XP</div>
			<div className="text-center">Level</div>
		</div>
	);
}
