import { Skeleton } from "@heroui/react";
import type { ReactNode } from "react";
import { LeaderboardTableSkeleton } from "@/modules/leaderboard/leaderboard-table-skeleton.tsx";
import { SidebarSectionSkeleton } from "@/modules/leaderboard/sidebar-section.tsx";

export function LeaderboardPageSkeleton() {
	return (
		<LeaderboardFrame
			description={<Skeleton className="h-6 w-96 max-w-full rounded-lg" />}
			heading={<Skeleton className="h-10 w-56 rounded-lg" />}
			icon={<Skeleton className="size-20 rounded-3xl" />}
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

export function LeaderboardFrame({ children, description, heading, icon, sidebar }: LeaderboardFrameProps) {
	return (
		<main className="container mx-auto flex flex-col gap-8 px-4 py-12 text-foreground">
			<header className="flex items-center gap-6 max-sm:flex-col max-sm:items-start">
				{icon}

				<div className="flex min-w-0 flex-col gap-1">
					{heading}

					{description}
				</div>
			</header>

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
	readonly sidebar: ReactNode;
}
