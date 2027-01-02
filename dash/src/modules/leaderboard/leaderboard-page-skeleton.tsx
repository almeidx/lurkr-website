import { Skeleton } from "@heroui/react";
import type { ReactNode } from "react";
import { LeaderboardTableSkeleton } from "@/modules/leaderboard/leaderboard-table-skeleton.tsx";
import { SidebarSection, SidebarSectionSkeleton } from "@/modules/leaderboard/sidebar-section.tsx";

export function LeaderboardPageSkeleton() {
	return (
		<LeaderboardFrame
			description={<Skeleton className="h-12 w-152 max-w-[calc(100%-4rem)] rounded-lg md:h-6" />}
			heading={<Skeleton className="h-8 w-56 rounded-lg md:h-9" />}
			icon={<Skeleton className="size-9 rounded-lg" />}
			sidebar={
				<>
					<SidebarSectionSkeleton rows={3} />
					<SidebarSectionSkeleton rows={2} />
					<SidebarSection title="How it works">
						<Skeleton className="h-26 w-full rounded-lg" />
					</SidebarSection>
				</>
			}
		>
			<LeaderboardTableSkeleton />
		</LeaderboardFrame>
	);
}

export function LeaderboardFrame({ children, description, heading, icon, sidebar }: LeaderboardFrameProps) {
	return (
		<div className="container mx-auto flex flex-col py-4 text-foreground">
			<header className="flex flex-col items-center justify-center gap-6">
				<div className="flex items-center gap-4">
					{icon}

					{heading}
				</div>

				{description}
			</header>

			<main className="mx-auto mt-8 grid w-full max-w-2xl grid-cols-1 gap-12 px-4 lg:max-w-6xl lg:grid-cols-[minmax(0,1fr)_24rem]">
				{children}

				<div className="flex flex-col gap-5">{sidebar}</div>
			</main>
		</div>
	);
}

interface LeaderboardFrameProps {
	readonly children: ReactNode;
	readonly description: ReactNode;
	readonly heading: ReactNode;
	readonly icon: ReactNode;
	readonly sidebar: ReactNode;
}
