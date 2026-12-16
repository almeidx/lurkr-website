import { Skeleton } from "@heroui/react";
import Star from "~icons/gravity-ui/star";
import { SectionHeader } from "@/modules/profile/section.tsx";

export function PremiumGuildManagerSkeleton() {
	return (
		<>
			<PremiumGuildHeader />
			<Skeleton className="h-10 w-full rounded-xl" />
		</>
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
