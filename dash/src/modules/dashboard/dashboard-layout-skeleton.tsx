import type { ReactNode } from "react";
import { DashboardMenuSkeleton } from "@/modules/dashboard/dashboard-menu-skeleton.tsx";
import { DashboardPageSkeleton } from "@/modules/dashboard/dashboard-page-skeleton.tsx";

export function DashboardLayoutSkeleton({ guildId }: { readonly guildId: string }) {
	return (
		<DashboardFrame menu={<DashboardMenuSkeleton guildId={guildId} />}>
			<DashboardPageSkeleton />
		</DashboardFrame>
	);
}

/** The menu beside the page, around a guild's dashboard and its skeleton. */
export function DashboardFrame({ children, menu }: { readonly children: ReactNode; readonly menu: ReactNode }) {
	return (
		<div className="flex justify-center text-foreground">
			<div className="relative container mt-5 flex">
				<div className="hidden flex-col py-4 md:mr-4 md:flex md:border-r md:border-border">{menu}</div>

				{children}
			</div>
		</div>
	);
}
