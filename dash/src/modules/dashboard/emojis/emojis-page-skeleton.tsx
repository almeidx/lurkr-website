import { SectionSkeleton, SettingsPageSkeleton } from "@/modules/dashboard/dashboard-page-skeleton.tsx";

export function EmojisPageSkeleton() {
	return (
		<SettingsPageSkeleton hasSwitch section="emojis">
			<SectionSkeleton className="h-48.5 @min-[26rem]:h-42.5" rows={1} />
		</SettingsPageSkeleton>
	);
}
