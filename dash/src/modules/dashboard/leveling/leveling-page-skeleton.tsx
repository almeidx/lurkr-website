import { SectionSkeleton, SettingsPageSkeleton } from "@/modules/dashboard/dashboard-page-skeleton.tsx";

/** The first cards, which are more than a screen of the page. */
export function LevelingPageSkeleton() {
	return (
		<SettingsPageSkeleton hasSwitch section="leveling">
			<SectionSkeleton className="h-87.75 @min-[26rem]:h-82.75" rows={3} />
			<SectionSkeleton className="h-138.75 @min-[26rem]:h-115.25 @xl:h-101.25 @4xl:h-97.25" rows={5} />
			<SectionSkeleton className="h-97 @min-[26rem]:h-84 @xl:h-77" rows={3} />
			<SectionSkeleton className="h-105.25 @min-[26rem]:h-98.25 @xl:h-92.25" rows={4} />
			<SectionSkeleton className="h-105.25 @min-[26rem]:h-98.25 @xl:h-92.25" rows={4} />
		</SettingsPageSkeleton>
	);
}
