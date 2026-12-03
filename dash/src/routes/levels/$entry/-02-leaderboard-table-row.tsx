import { Disclosure, Surface } from "@heroui/react";
import { useRouter } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { toast } from "sonner";
import fallbackAvatarImg from "@/assets/fallback-avatar.webp";
import { ImageWithFallback } from "@/components/ImageWithFallback.tsx";
import { RadialProgressBar } from "@/components/RadialProgressBar.tsx";
import { resetUserLevel } from "@/routes/levels/$entry/-actions.ts";
import type { GetLevelsResponse } from "@/routes/levels/$entry/-leaderboard-types.ts";
import { type Snowflake, userAvatar } from "@/utils/discord-cdn.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";
import { formatNumber } from "@/utils/format-number.ts";
import { isSnowflake } from "@/utils/is-snowflake.ts";

const Confirmation = lazy(async () =>
	import("@/components/Confirmation.tsx").then((mod) => ({ default: mod.Confirmation })),
);

export function LeaderboardTableRow({ guildId, row, isManager }: LeaderboardTableRowProps) {
	const router = useRouter();

	async function handleResetLevelConfirm() {
		try {
			const result = await resetUserLevel({ data: { guildId, userId: row.userId } });

			if (result.ok) {
				await router.invalidate();
				toast.success(`Reset ${row.user.username}'s level`);
			} else {
				toast.error("Failed to reset level", { description: result.error });
			}
		} catch (error) {
			toast.error(extractErrorMessage(error, "Failed to reset level."));
		}
	}

	return (
		<Disclosure>
			<Disclosure.Heading>
				<Disclosure.Trigger className="flex w-full items-center gap-1 rounded-2xl py-1 transition-colors hover:bg-default">
					<div className="flex max-w-[15%] min-w-14 justify-center">
						<div
							className="text-shadow-regular flex size-8 items-center justify-center rounded-full font-bold"
							style={{ backgroundColor: getRankColor(row.rank) }}
							title={row.rank.toString()}
						>
							{row.rank > 999 ? ":D" : row.rank}
						</div>
					</div>

					<div className="flex w-full items-center truncate">
						<ImageWithFallback
							alt={`${row.user.username} avatar`}
							className="mr-4 size-8 rounded-full"
							fallback={fallbackAvatarImg}
							height={32}
							src={userAvatar(row.userId, row.user.avatar, { format: "webp", size: 32 })}
							width={32}
						/>

						<p className="max-w-40 sm:max-w-96">{row.user.username}</p>
					</div>

					<div className="hidden max-w-[15%] min-w-14 text-center xs:block">{formatNumber(row.messageCount)}</div>

					<div className="hidden max-w-[15%] min-w-14 text-center sm:block">{formatNumber(row.xp)}</div>

					<div className="flex max-w-[15%] min-w-14 items-center justify-center">
						<RadialProgressBar color={row.user.accentColour} num={row.level} percentage={row.progress} />
					</div>
				</Disclosure.Trigger>
			</Disclosure.Heading>

			<Disclosure.Content>
				<Disclosure.Body className="px-0 pb-0">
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

								<Suspense>
									<Confirmation buttonText="Reset level" onConfirm={handleResetLevelConfirm} size="sm" variant="danger">
										Are you sure you want to reset {row.user.username}'s level?
									</Confirmation>
								</Suspense>
							</div>
						)}
					</Surface>
				</Disclosure.Body>
			</Disclosure.Content>
		</Disclosure>
	);
}

function getRankColor(rank: number) {
	return rank === 1 ? "#faa61a" : rank === 2 ? "#cad5db" : rank === 3 ? "#a54e00" : "#171717";
}

interface LeaderboardTableRowProps {
	readonly guildId: Snowflake;
	readonly row: GetLevelsResponse["levels"][number];
	readonly isManager: boolean;
}
