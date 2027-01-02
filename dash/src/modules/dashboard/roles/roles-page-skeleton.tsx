import { SectionSkeleton, SettingsPageSkeleton } from "@/modules/dashboard/dashboard-page-skeleton.tsx";

export function RolesPageSkeleton() {
	return (
		<SettingsPageSkeleton section="roles">
			<SectionSkeleton className="h-99.75 @min-[26rem]:h-88.75" rows={4} />
			<SectionSkeleton className="h-85 @min-[26rem]:h-68" rows={3} />
			<SectionSkeleton className="h-99.75 @min-[26rem]:h-88.75" rows={4} />
		</SettingsPageSkeleton>
	);
}
