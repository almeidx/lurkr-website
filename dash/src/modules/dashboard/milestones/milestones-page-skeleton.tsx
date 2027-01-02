import { SectionSkeleton, SettingsPageSkeleton } from "@/modules/dashboard/dashboard-page-skeleton.tsx";

export function MilestonesPageSkeleton() {
	return (
		<SettingsPageSkeleton hasSwitch section="milestones">
			<SectionSkeleton className="h-216.75 @min-[26rem]:h-201.75 @xl:h-182.75 @4xl:h-175.75" rows={8} />
		</SettingsPageSkeleton>
	);
}
