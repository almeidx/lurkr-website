import { DashboardPageSkeleton, SectionSkeleton } from "@/modules/dashboard/dashboard-page-skeleton.tsx";

export function ImportPageSkeleton() {
	return (
		<DashboardPageSkeleton section="import">
			<SectionSkeleton className="h-120 @min-[26rem]:h-113 @xl:h-102" rows={5} />
			<SectionSkeleton className="h-102 @min-[26rem]:h-101 @xl:h-88" rows={4} />
		</DashboardPageSkeleton>
	);
}
