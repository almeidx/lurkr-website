import { Card, Skeleton } from "@heroui/react";
import type { PropsWithChildren } from "react";
import { DashboardPage, DashboardPageBody } from "@/modules/dashboard/dashboard-page.tsx";
import { SECTION_CLASS_NAME } from "@/modules/dashboard/section.tsx";
import type { DashboardSectionId } from "@/modules/dashboard/sections.ts";

/** The page of a section while its data loads, with a `SectionSkeleton` for each of its cards as `children`. */
export function DashboardPageSkeleton({ children, section }: DashboardPageSkeletonProps) {
	return (
		<DashboardPage section={section}>
			{/* The navigation progress bar announces the loading page */}
			<div aria-busy className="@container">
				<DashboardPageBody>{children}</DashboardPageBody>
			</div>
		</DashboardPage>
	);
}

/** `DashboardPageSkeleton` of a settings form: under the title, its save button and, if it has one, its switch. */
export function SettingsPageSkeleton({ children, hasSwitch = false, section }: SettingsPageSkeletonProps) {
	return (
		<DashboardPageSkeleton section={section}>
			<div className="flex flex-col gap-3 md:flex-row md:items-center">
				{hasSwitch && <Skeleton className="h-9 w-65 rounded-2xl" />}
				<Skeleton className="h-10 w-40 rounded-full md:h-9" />
			</div>

			{children}
		</DashboardPageSkeleton>
	);
}

/**
 * A `Section` while its content loads: a title over `rows` lines. `className` gives it the height the loaded card was
 * measured to have. That depends on how its texts wrap, so on the width of the page and not of the screen, which the
 * menu takes a part of: 358px on a phone, and 441, 697 and 963px on screens of 768, 1024 and 1280px. Measure it again
 * after a change to the card.
 */
export function SectionSkeleton({ className, rows }: SectionSkeletonProps) {
	return (
		<Card className={`${SECTION_CLASS_NAME} ${className}`}>
			<Skeleton className="h-7 w-56 max-w-full shrink-0 rounded-lg" />

			<div className="flex flex-1 flex-col justify-around">
				{Array.from({ length: rows }, (_, row) => (
					// oxlint-disable-next-line react/no-array-index-key -- a fixed list of placeholders
					<Skeleton className="h-10 w-full max-w-3xl rounded-xl" key={row} />
				))}
			</div>
		</Card>
	);
}

type DashboardPageSkeletonProps = PropsWithChildren<{ readonly section: DashboardSectionId }>;

interface SettingsPageSkeletonProps extends DashboardPageSkeletonProps {
	readonly hasSwitch?: boolean;
}

interface SectionSkeletonProps {
	readonly className: string;
	readonly rows: number;
}
