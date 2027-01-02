import { SectionSkeleton, SettingsPageSkeleton } from "@/modules/dashboard/dashboard-page-skeleton.tsx";

export function AutoPublishingPageSkeleton() {
	return (
		<SettingsPageSkeleton section="auto-publishing">
			<SectionSkeleton className="h-48.5 @xl:h-42.5" rows={1} />
		</SettingsPageSkeleton>
	);
}
