import { Skeleton } from "@heroui/react";
import type { ReactNode } from "react";
import { LeaderboardTableSkeleton } from "@/modules/leaderboard/leaderboard-table-skeleton.tsx";
import { SidebarSectionSkeleton } from "@/modules/leaderboard/sidebar-section.tsx";

/** One card a place, the first the widest and the tallest. */
export const PODIUM_CLASS_NAME = "grid items-end gap-4 md:grid-cols-[1.3fr_1fr_1fr]";
export const PODIUM_HEIGHTS = ["md:min-h-80", "md:min-h-70", "md:min-h-64"];

export function LeaderboardPageSkeleton({ hasPodium = true }: { readonly hasPodium?: boolean }) {
	return (
		<LeaderboardFrame
			description={<Skeleton className="h-6 w-96 max-w-full rounded-lg" />}
			heading={<Skeleton className="h-10 w-56 rounded-lg" />}
			icon={<Skeleton className="size-20 rounded-3xl" />}
			podium={
				hasPodium ? (
					<div className={PODIUM_CLASS_NAME}>
						{PODIUM_HEIGHTS.map((height) => (
							<Skeleton className={`h-64 rounded-3xl ${height}`} key={height} />
						))}
					</div>
				) : null
			}
			sidebar={
				<>
					<SidebarSectionSkeleton rows={3} />
					<SidebarSectionSkeleton rows={2} />
					<SidebarSectionSkeleton rows={2} />
				</>
			}
		>
			<LeaderboardTableSkeleton />
		</LeaderboardFrame>
	);
}

export function LeaderboardFrame({ children, description, heading, icon, podium, sidebar }: LeaderboardFrameProps) {
	return (
		<main id="content" className="container mx-auto flex flex-col gap-8 px-4 py-12 text-foreground">
			<header className="flex items-center gap-6 max-sm:flex-col max-sm:items-start">
				{icon}

				<div className="flex min-w-0 flex-col gap-1">
					{heading}

					{description}
				</div>
			</header>

			{podium}

			<div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_24rem]">
				{children}

				<aside aria-label="How this server levels" className="flex flex-col gap-4">
					{sidebar}
				</aside>
			</div>
		</main>
	);
}

interface LeaderboardFrameProps {
	readonly children: ReactNode;
	readonly description: ReactNode;
	readonly heading: ReactNode;
	readonly icon: ReactNode;
	/** The first three members, on the first page. */
	readonly podium: ReactNode;
	readonly sidebar: ReactNode;
}
