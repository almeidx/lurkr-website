import { Skeleton } from "@heroui/react";
import Star from "~icons/gravity-ui/star";
import { SectionHeader } from "@/modules/profile/section.tsx";

export function PremiumGuildManagerSkeleton() {
	return (
		<>
			<PremiumGuildHeader />
			{/* What most users see: how to get the benefits */}
			<Skeleton className="h-16 w-full rounded-xl sm:h-11" />
		</>
	);
}

/** The form of a user who has the benefits, with the button that takes them off the server that has them, if one does. */
export function PremiumGuildFormSkeleton({ hasPremiumGuild }: { readonly hasPremiumGuild: boolean }) {
	return (
		<div aria-busy className="flex flex-col gap-3 sm:flex-row sm:items-center">
			<Skeleton className="h-10.5 w-full rounded-field sm:h-9.5" />
			{hasPremiumGuild && <Skeleton className="h-10 w-21.5 shrink-0 rounded-full md:h-9" />}
		</div>
	);
}

export function PremiumGuildHeader() {
	return (
		<SectionHeader
			description="Assign your premium benefits to a server for increased configuration limits."
			icon={Star}
			title="Premium Guild"
		/>
	);
}
