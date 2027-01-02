import { SectionSkeleton, SettingsPageSkeleton } from "@/modules/dashboard/dashboard-page-skeleton.tsx";

export function MultipliersPageSkeleton() {
	return (
		<SettingsPageSkeleton section="multipliers">
			<SectionSkeleton className="h-82.25 @min-[26rem]:h-77.25 @xl:h-67.25" rows={3} />
			<SectionSkeleton className="h-143.25 @min-[26rem]:h-129.75 @xl:h-107.75" rows={5} />
			<SectionSkeleton className="h-101 @min-[26rem]:h-83.5 @xl:h-67.5" rows={3} />
		</SettingsPageSkeleton>
	);
}
