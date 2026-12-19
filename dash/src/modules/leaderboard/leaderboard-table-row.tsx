import { Disclosure, Surface } from "@heroui/react";
import type { ReactNode } from "react";
import { ImageWithFallback } from "@/components/image-with-fallback.tsx";
import type { Level } from "@/modules/leaderboard/api-types.ts";
import { RadialProgressBar } from "@/modules/leaderboard/radial-progress-bar.tsx";
import { userAvatar } from "@/utils/discord-cdn.ts";
import { formatNumber } from "@/utils/format-number.ts";
import { isSnowflake } from "@/utils/snowflake.ts";

export function LeaderboardTableRow({ renderAdminActions, row, showDetails }: LeaderboardTableRowProps) {
	return (
		<Disclosure className="col-span-full grid grid-cols-subgrid" id={row.userId}>
			<Disclosure.Heading className="col-span-full grid grid-cols-subgrid">
				<Disclosure.Trigger className="col-span-full grid grid-cols-subgrid items-center rounded-2xl px-2 py-1.5 text-left transition-colors hover:bg-default">
					<div className="text-center text-lg font-bold tabular-nums">{row.rank}</div>

					<div className="flex min-w-0 items-center gap-4">
						<ImageWithFallback
							alt={`${row.user.username} avatar`}
							className="size-8 shrink-0 rounded-full"
							height={32}
							src={userAvatar(row.userId, row.user.avatar, { format: "webp", size: 64 })}
							width={32}
						/>

						<p className="truncate font-semibold">{row.user.username}</p>
					</div>

					<div className="hidden text-center tabular-nums xs:block">{formatNumber(row.messageCount)}</div>

					<div className="hidden text-center tabular-nums sm:block">{formatNumber(row.xp)}</div>

					<div className="flex justify-center">
						<RadialProgressBar color={row.user.accentColour} num={row.level} percentage={row.progress} />
					</div>
				</Disclosure.Trigger>
			</Disclosure.Heading>

			<Disclosure.Content className="col-span-full">
				{showDetails && (
					<div className="py-1">
						<Surface className="flex flex-col justify-between gap-4 rounded-2xl p-4 md:flex-row" variant="secondary">
							<div>
								<p>
									Experience: <span className="text-muted">{row.xp.toLocaleString("en")}</span>
								</p>
								<p>
									Experience until next level:{" "}
									<span className="text-muted">{(row.nextLevelXp - row.xp).toLocaleString("en")}</span>
								</p>
								<p>
									Progress: <span className="text-muted">{row.progress.toFixed(1)}%</span>
								</p>
								<p>
									Messages: <span className="text-muted">{row.messageCount.toLocaleString("en")}</span>
								</p>
							</div>

							{renderAdminActions && isSnowflake(row.userId) && (
								<div>
									<p className="mb-2">Admin actions:</p>

									<div className="flex flex-wrap gap-2">{renderAdminActions(row)}</div>
								</div>
							)}
						</Surface>
					</div>
				)}
			</Disclosure.Content>
		</Disclosure>
	);
}

interface LeaderboardTableRowProps {
	readonly renderAdminActions: ((member: Level) => ReactNode) | undefined;
	readonly row: Level;
	/** Whether to render the collapsed details. The server does not: see `LeaderboardTable`. */
	readonly showDetails: boolean;
}
