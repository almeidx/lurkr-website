import { Skeleton } from "@heroui/react";
import type { ReactNode } from "react";
import Picture from "~icons/gravity-ui/picture";
import { SectionHeader } from "@/modules/profile/section.tsx";

export function BackgroundManagerSkeleton() {
	return (
		<>
			<BackgroundHeader />
			<BackgroundPreviewSkeleton />
		</>
	);
}

export function BackgroundPreviewSkeleton() {
	return <Skeleton className="aspect-4/2 w-full rounded-2xl sm:aspect-4/1" />;
}

export function BackgroundHeader({ action }: { readonly action?: ReactNode }) {
	return (
		<SectionHeader
			action={action}
			description="Used as the background of your rank card."
			icon={Picture}
			title="Background Image"
		/>
	);
}
