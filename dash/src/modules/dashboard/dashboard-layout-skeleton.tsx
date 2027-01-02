import { useMatches, useRouter } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { DashboardMenuSkeleton } from "@/modules/dashboard/dashboard-menu-skeleton.tsx";

export function DashboardLayoutSkeleton({ guildId }: { readonly guildId: string }) {
	const { routesById } = useRouter();
	// The page of the section that is being opened, which loads once its guild has
	const sectionRouteId = useMatches({ select: (matches) => matches.at(-1)?.routeId });
	const PageSkeleton = sectionRouteId && routesById[sectionRouteId].options.pendingComponent;

	return (
		<DashboardFrame menu={<DashboardMenuSkeleton guildId={guildId} />}>
			{/* oxlint-disable-next-line react/static-components -- a route's own component, looked up here and not created */}
			{PageSkeleton && <PageSkeleton />}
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
