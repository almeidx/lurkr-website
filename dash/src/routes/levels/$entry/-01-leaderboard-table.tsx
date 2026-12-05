import { DisclosureGroup } from "@heroui/react";
import { LeaderboardTableRow } from "@/routes/levels/$entry/-02-leaderboard-table-row.tsx";
import type { GetLevelsResponse } from "@/routes/levels/$entry/-leaderboard-types.ts";
import type { Snowflake } from "@/utils/discord-cdn.ts";

export function LeaderboardTable({ data, guildId, isManager }: LeaderboardTableProps) {
	return (
		// The rows are one group: opening a member's details closes the ones that were open
		<DisclosureGroup className="grid grid-cols-[3.5rem_minmax(0,1fr)_3.5rem] gap-x-2 gap-y-4 xs:grid-cols-[3.5rem_minmax(0,1fr)_4rem_3.5rem] sm:grid-cols-[3.5rem_minmax(0,1fr)_4rem_4rem_3.5rem]">
			{/* Beside the sidebar, the column headings sit on the line of its first card's title */}
			<div className="col-span-full grid grid-cols-subgrid px-2 text-sm lg:mt-4 lg:h-8 lg:items-center">
				<div className="text-center">Rank</div>
				<div>User</div>
				<div className="hidden text-center xs:block">Msgs</div>
				<div className="hidden text-center sm:block">Exp</div>
				<div className="text-center">Level</div>
			</div>

			{data.map((row) => (
				<LeaderboardTableRow guildId={guildId} isManager={isManager} key={row.userId} row={row} />
			))}
		</DisclosureGroup>
	);
}
interface LeaderboardTableProps {
	readonly data: GetLevelsResponse["levels"];
	readonly guildId: Snowflake;
	readonly isManager: boolean;
}
