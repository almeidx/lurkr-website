import { Skeleton } from "@heroui/react";
import { DashboardPageSkeleton, SectionSkeleton } from "@/modules/dashboard/dashboard-page-skeleton.tsx";

/** The page of a server whose member count is tracked: the switch, the count, the range, two graphs and the prediction. */
export function GrowthPageSkeleton() {
	return (
		<DashboardPageSkeleton section="growth">
			<Skeleton className="h-9 w-68 max-w-full rounded-2xl" />
			<SectionSkeleton className="h-36" rows={1} />
			<SectionSkeleton className="h-128.25 @min-[26rem]:h-112.25 @xl:h-91.25 @4xl:h-86.25" rows={4} />
			<SectionSkeleton className="h-99" rows={4} />
			<SectionSkeleton className="h-99" rows={4} />
			<SectionSkeleton className="h-236.25 @min-[26rem]:h-161.75 @xl:h-151.75" rows={7} />
		</DashboardPageSkeleton>
	);
}
