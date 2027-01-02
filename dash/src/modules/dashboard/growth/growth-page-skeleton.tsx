import { Card, Skeleton } from "@heroui/react";
import { DashboardPageSkeleton } from "@/modules/dashboard/dashboard-page-skeleton.tsx";
import { SECTION_CLASS_NAME } from "@/modules/dashboard/section.tsx";

/**
 * The page of a server whose member count was never tracked, as most are: the switch, the notice that it is off, the
 * count, and two cards that say why there are no graphs and no prediction.
 */
export function GrowthPageSkeleton() {
	return (
		<DashboardPageSkeleton section="growth">
			<Skeleton className="h-9 w-68 max-w-full rounded-2xl" />
			<Skeleton className="h-22 rounded-3xl @xl:h-17" />
			<TextCardSkeleton className="h-30" />
			<TextCardSkeleton className="h-31 @min-[26rem]:h-26 @4xl:h-21" />
			<TextCardSkeleton className="h-42 @min-[26rem]:h-37 @4xl:h-32" hasTitle />
		</DashboardPageSkeleton>
	);
}

/** A card of text, whose lines are too few for the rows of a `SectionSkeleton`. `className` gives it its height. */
function TextCardSkeleton({ className, hasTitle = false }: TextCardSkeletonProps) {
	return (
		<Card className={`${SECTION_CLASS_NAME} ${className}`}>
			{hasTitle && <Skeleton className="h-7 w-56 max-w-full shrink-0 rounded-lg" />}
			<Skeleton className="w-full max-w-3xl flex-1 rounded-lg" />
		</Card>
	);
}

interface TextCardSkeletonProps {
	readonly className: string;
	readonly hasTitle?: boolean;
}
