import { Button, Chip, Disclosure, ProgressBar, Surface } from "@heroui/react";
import clsx from "clsx";
import type { CSSProperties, ReactNode } from "react";
import { CutText } from "@/components/cut-text.tsx";
import { ImageWithFallback } from "@/components/image-with-fallback.tsx";
import type { Level } from "@/modules/leaderboard/api-types.ts";
import { PODIUM_CLASS_NAME, PODIUM_HEIGHTS } from "@/modules/leaderboard/leaderboard-page-skeleton.tsx";
import { userAvatar } from "@/utils/discord-cdn.ts";
import { formatNumber } from "@/utils/format-number.ts";
import { isSnowflake } from "@/utils/snowflake.ts";

const RANK_SIZES = ["7rem", "5.5rem", "4.6rem"];

/** The first three members of a leaderboard, whose details are on their cards instead of in a row of the table. */
export function Podium({ members, renderAdminActions }: PodiumProps) {
	return (
		<ol className={PODIUM_CLASS_NAME}>
			{members.map((member, index) => (
				<Surface
					className={clsx(
						"lift flex min-w-0 flex-col justify-between gap-5 rounded-3xl p-6 lg:p-7",
						PODIUM_HEIGHTS[index],
					)}
					key={member.userId}
					render={(props) => <li {...(props as object)} />}
				>
					<div className="flex items-start justify-between gap-4">
						<p className="cut-2" style={{ "--cut-size": RANK_SIZES[index] } as CSSProperties}>
							<CutText>{`#${member.rank}`}</CutText>
						</p>

						<ImageWithFallback
							alt={`${member.user.username} avatar`}
							className={clsx("shrink-0 rounded-full", index === 0 ? "size-20" : "size-14")}
							height={80}
							src={userAvatar(member.userId, member.user.avatar, { format: "webp", size: 128 })}
							width={80}
						/>
					</div>

					<div>
						<h2 className={clsx("truncate leading-tight font-extrabold", index === 0 ? "text-4xl" : "text-2xl")}>
							{member.user.username}
						</h2>
						<p className="tabular-nums" title={`${member.xp.toLocaleString("en")} XP`}>
							{formatNumber(member.xp)} XP from {member.messageCount.toLocaleString("en")} messages
						</p>
					</div>

					<div className="flex items-center gap-3.5">
						<Chip className="shrink-0 bg-accent font-bold text-accent-foreground tabular-nums" size="lg">
							Level {member.level}
						</Chip>

						<ProgressBar
							aria-label={`Progress to level ${member.level + 1}`}
							className="min-w-0 flex-1"
							value={member.progress}
							valueLabel={`${(member.nextLevelXp - member.xp).toLocaleString("en")} XP to go`}
						>
							<ProgressBar.Output className="text-sm text-muted tabular-nums" />
							<ProgressBar.Track>
								<ProgressBar.Fill style={{ background: member.user.accentColour ?? "var(--coral)" }} />
							</ProgressBar.Track>
						</ProgressBar>
					</div>

					{renderAdminActions && isSnowflake(member.userId) ? (
						<Disclosure>
							<Disclosure.Heading>
								<Button aria-label={`Manage ${member.user.username}`} size="sm" slot="trigger" variant="secondary">
									Manage
									<Disclosure.Indicator />
								</Button>
							</Disclosure.Heading>
							<Disclosure.Content>
								<div className="flex flex-wrap gap-2 pt-3">{renderAdminActions(member)}</div>
							</Disclosure.Content>
						</Disclosure>
					) : null}
				</Surface>
			))}
		</ol>
	);
}

interface PodiumProps {
	readonly members: readonly Level[];
	/** What a manager of the server can do to a member. Left out for anyone else. */
	readonly renderAdminActions: ((member: Level) => ReactNode) | undefined;
}
