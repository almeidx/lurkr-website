import { Skeleton } from "@heroui/react";
import type { ReactNode } from "react";
import { DashboardPage, DashboardPageBody } from "@/modules/dashboard/dashboard-page.tsx";

export function GrowthPageSkeleton() {
	return (
		<GrowthFrame>
			<div aria-busy className="flex flex-col gap-4">
				<Skeleton className="h-9 w-68 max-w-full rounded-2xl" />
				<Skeleton className="h-36 w-full rounded-3xl" />
				<Skeleton className="h-80 w-full rounded-3xl" />
				<Skeleton className="h-96 w-full rounded-3xl" />
			</div>
		</GrowthFrame>
	);
}

export function GrowthFrame({ children }: { readonly children: ReactNode }) {
	return (
		<DashboardPage
			description="How your server's member count changes over time. Lurkr records it every day at 00:00 UTC and shows each count on the day it was recorded."
			section="growth"
		>
			<DashboardPageBody>{children}</DashboardPageBody>
		</DashboardPage>
	);
}
