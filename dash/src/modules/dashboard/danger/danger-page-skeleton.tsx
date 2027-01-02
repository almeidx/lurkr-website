import { DashboardPageSkeleton, SectionSkeleton } from "@/modules/dashboard/dashboard-page-skeleton.tsx";

export function DangerPageSkeleton() {
	return (
		<DashboardPageSkeleton section="danger">
			<SectionSkeleton className="h-105.25 @sm:h-86.25 @xl:h-75.25" rows={3} />
		</DashboardPageSkeleton>
	);
}
