import { Skeleton } from "@heroui/react";
import type { ReactNode } from "react";
import Picture from "~icons/gravity-ui/picture";
import { SectionHeader } from "@/modules/profile/section.tsx";

export function BackgroundManagerSkeleton({ hasBackground = false }: { readonly hasBackground?: boolean }) {
	return hasBackground ? (
		<>
			<BackgroundHeader
				action={
					<div className="flex gap-2">
						<Skeleton className="h-9 w-24 rounded-full md:h-8" />
						<Skeleton className="size-9 rounded-full md:size-8" />
					</div>
				}
			/>
			<BackgroundPreviewSkeleton />
		</>
	) : (
		<>
			<BackgroundHeader />
			{/* The dropzone */}
			<Skeleton className="aspect-4/2 w-full rounded-2xl sm:aspect-4/1" />
		</>
	);
}

export function BackgroundPreviewSkeleton() {
	return <Skeleton className="aspect-4/1 w-full rounded-2xl" />;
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
