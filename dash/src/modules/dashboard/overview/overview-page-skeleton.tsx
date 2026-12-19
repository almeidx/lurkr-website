import { Chip, Skeleton } from "@heroui/react";
import { typographyVariants } from "@heroui/styles";
import { type ReactNode, useId } from "react";
import { PAGE_CLASS_NAME } from "@/modules/dashboard/dashboard-page.tsx";
import { Greeting } from "@/modules/dashboard/greeting.tsx";
import { ItemStatusSkeleton } from "@/modules/dashboard/overview/item-status-skeleton.tsx";
import { OVERVIEW_ITEM_COUNT } from "@/modules/dashboard/overview/overview-statuses.ts";
import { DASHBOARD_GROUPS } from "@/modules/dashboard/sections.ts";
import type { User } from "@/modules/session/api-types.ts";

const GROUP_ROWS = Math.round(OVERVIEW_ITEM_COUNT / DASHBOARD_GROUPS.length);

export function OverviewPageSkeleton() {
	return (
		<OverviewFrame intro={<Skeleton className="h-6 w-64 max-w-full rounded-lg" />}>
			{DASHBOARD_GROUPS.map((group) => (
				<OverviewGroup count={<Skeleton className="h-6 w-16 rounded-full" />} key={group} name={group}>
					{Array.from({ length: GROUP_ROWS }, (_, index) => (
						// oxlint-disable-next-line react/no-array-index-key -- a fixed list of placeholders
						<li key={index}>
							<ItemStatusSkeleton />
						</li>
					))}
				</OverviewGroup>
			))}
		</OverviewFrame>
	);
}

export function OverviewFrame({ children, intro, notices, user }: OverviewFrameProps) {
	return (
		<main id="content" className={PAGE_CLASS_NAME}>
			<header className="flex items-center gap-5">
				<Greeting heading="h1" user={user}>
					{intro}
				</Greeting>
			</header>

			{notices}

			<div className="flex flex-col gap-4">{children}</div>
		</main>
	);
}

/** The systems of one part of the server, after how many of them are set up. */
export function OverviewGroup({ children, count, name }: OverviewGroupProps) {
	const headingId = useId();

	return (
		<section aria-labelledby={headingId} className="section">
			<div className="section__top justify-between">
				<h2 className={typographyVariants({ type: "h3" }).base()} id={headingId}>
					{name}
				</h2>
				{typeof count === "string" ? (
					<Chip className="bg-(--layer-row) font-bold text-foreground tabular-nums" size="lg">
						{count}
					</Chip>
				) : (
					count
				)}
			</div>

			<ul className="flex flex-col gap-1.5">{children}</ul>
		</section>
	);
}

interface OverviewFrameProps {
	readonly children: ReactNode;
	readonly intro: ReactNode;
	/** What needs attention, above the systems. */
	readonly notices?: ReactNode;
	readonly user?: User | undefined;
}

interface OverviewGroupProps {
	readonly children: ReactNode;
	readonly count: ReactNode;
	readonly name: string;
}
