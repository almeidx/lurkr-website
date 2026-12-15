import { Disclosure, Surface, toast } from "@heroui/react";
import { useQueryClient } from "@tanstack/react-query";
import clsx from "clsx";
import { type CSSProperties, lazy, Suspense } from "react";
import fallbackAvatarImg from "@/assets/fallback-avatar.webp";
import { ImageWithFallback } from "@/components/ImageWithFallback.tsx";
import { RadialProgressBar } from "@/components/RadialProgressBar.tsx";
import { queryKeys } from "@/lib/query-keys.ts";
import { resetUserLevel } from "@/routes/levels/$entry/-actions.ts";
import type { GetLevelsResponse } from "@/routes/levels/$entry/-leaderboard-types.ts";
import { type Snowflake, userAvatar } from "@/utils/discord-cdn.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";
import { formatNumber } from "@/utils/format-number.ts";
import { isSnowflake } from "@/utils/is-snowflake.ts";

const Confirmation = lazy(async () =>
	import("@/components/Confirmation.tsx").then((mod) => ({ default: mod.Confirmation })),
);
const EditMemberDialog = lazy(async () =>
	import("@/routes/levels/$entry/-edit-member-dialog.tsx").then((mod) => ({ default: mod.EditMemberDialog })),
);

export function LeaderboardTableRow({ guildId, row, isManager, showDetails, xpCurve }: LeaderboardTableRowProps) {
	const queryClient = useQueryClient();

	async function handleResetLevelConfirm() {
		try {
			const result = await resetUserLevel({ data: { guildId, userId: row.userId } });

			if (result.ok) {
				// The leaderboard is keyed by its vanity or by its id: every leaderboard on screen loads again
				await queryClient.invalidateQueries({ queryKey: queryKeys.levels() });
				toast.success(`Reset ${row.user.username}'s level`);
			} else {
				toast.danger("Failed to reset level", { description: result.error });
			}
		} catch (error) {
			toast.danger(extractErrorMessage(error, "Failed to reset level."));
		}
	}

	return (
		<Disclosure className="col-span-full grid grid-cols-subgrid" id={row.userId}>
			<Disclosure.Heading className="col-span-full grid grid-cols-subgrid">
				<Disclosure.Trigger className="col-span-full grid grid-cols-subgrid items-center rounded-2xl px-2 py-1 text-left transition-colors hover:bg-default">
					<div className="flex justify-center">
						<div
							className={clsx(
								"flex h-8 items-center justify-center rounded-full font-bold",
								row.rank > 3 && "text-shadow-regular",
								row.rank > 999 ? "px-1 text-sm" : "w-8",
							)}
							style={getRankStyle(row.rank)}
						>
							{row.rank}
						</div>
					</div>

					<div className="flex min-w-0 items-center gap-4">
						<ImageWithFallback
							alt={`${row.user.username} avatar`}
							className="size-8 shrink-0 rounded-full"
							fallback={fallbackAvatarImg}
							height={32}
							src={userAvatar(row.userId, row.user.avatar, { format: "webp", size: 32 })}
							width={32}
						/>

						<p className="truncate">{row.user.username}</p>
					</div>

					<div className="hidden text-center xs:block">{formatNumber(row.messageCount)}</div>

					<div className="hidden text-center sm:block">{formatNumber(row.xp)}</div>

					<div className="flex justify-center">
						<RadialProgressBar color={row.user.accentColour} num={row.level} percentage={row.progress} />
					</div>
				</Disclosure.Trigger>
			</Disclosure.Heading>

			<Disclosure.Content className="col-span-full">
				{showDetails && (
					<div className="pt-2">
						<Surface className="flex flex-col justify-between gap-4 rounded-2xl p-4 md:flex-row">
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

							{isManager && isSnowflake(row.userId) && (
								<div>
									<p className="mb-2">Admin actions:</p>

									<div className="flex flex-wrap gap-2">
										<Suspense>
											<EditMemberDialog guildId={guildId} row={row} xpCurve={xpCurve} />
										</Suspense>

										<Suspense>
											<Confirmation
												buttonText="Reset level"
												onConfirm={handleResetLevelConfirm}
												size="sm"
												variant="danger"
											>
												Are you sure you want to reset {row.user.username}'s level?
											</Confirmation>
										</Suspense>
									</div>
								</div>
							)}
						</Surface>
					</div>
				)}
			</Disclosure.Content>
		</Disclosure>
	);
}

function getRankStyle(rank: number): CSSProperties {
	// The medals keep their colours in both modes, so their labels do too: the page's text colour would be under 4.5:1
	// on gold and silver in dark mode and on bronze in light mode
	if (rank === 1) return { backgroundColor: "#faa61a", color: "var(--eclipse)" };
	if (rank === 2) return { backgroundColor: "#cad5db", color: "var(--eclipse)" };
	if (rank === 3) return { backgroundColor: "#a54e00", color: "var(--snow)" };
	return { backgroundColor: "var(--background)" };
}

interface LeaderboardTableRowProps {
	readonly guildId: Snowflake;
	readonly row: GetLevelsResponse["levels"][number];
	readonly isManager: boolean;
	/** Whether to render the collapsed details. The server does not: see `LeaderboardTable`. */
	readonly showDetails: boolean;
	readonly xpCurve: GetLevelsResponse["xpCurve"];
}
