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
		<div className="container mx-auto flex items-start gap-6 px-4 pt-6 pb-14 text-foreground">
			{/* Under the navbar. On a short screen it scrolls by itself */}
			<div className="sticky top-22 max-h-[calc(100dvh-6.5rem)] w-60 shrink-0 overflow-y-auto rounded-3xl max-md:hidden lg:w-68">
				{menu}
			</div>

			<div className="flex min-w-0 flex-1 flex-col">{children}</div>
		</div>
	);
}
