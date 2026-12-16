import { Skeleton } from "@heroui/react";
import Palette from "~icons/gravity-ui/palette";
import { SectionHeader } from "@/modules/profile/section.tsx";

export function AccentColorPickerSkeleton() {
	return (
		<>
			<AccentColorHeader />

			<div className="flex flex-col gap-3 sm:flex-row sm:items-start">
				<Skeleton className="h-10 w-36 rounded-xl" />
				<Skeleton className="h-10 w-52 rounded-full" />
			</div>
		</>
	);
}

export function AccentColorHeader() {
	return (
		<SectionHeader
			description="Used as the progress bar color of your rank card."
			icon={Palette}
			title="Accent Color"
		/>
	);
}
