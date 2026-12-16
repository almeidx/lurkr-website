import { useSuspenseQuery } from "@tanstack/react-query";
import { Outlet } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { guildMetadataQueryOptions } from "@/modules/dashboard/api.ts";
import { DashboardMenu, DashboardMenuSkeleton } from "@/modules/dashboard/dashboard-menu.tsx";
import { DashboardPageSkeleton } from "@/modules/dashboard/dashboard-page-skeleton.tsx";
import { UnknownGuildOrMissingAccess } from "@/modules/dashboard/unknown-guild.tsx";

/** A guild's dashboard: its menu beside the page of the section that is open. */
export function DashboardLayout({ guildId }: { readonly guildId: string }) {
	const { data: guild } = useSuspenseQuery(guildMetadataQueryOptions(guildId));

	if (!guild) {
		return <UnknownGuildOrMissingAccess />;
	}

	return (
		<DashboardFrame menu={<DashboardMenu guild={guild} />}>
			<Outlet />
		</DashboardFrame>
	);
}

export function DashboardLayoutSkeleton({ guildId }: { readonly guildId: string }) {
	return (
		<DashboardFrame menu={<DashboardMenuSkeleton guildId={guildId} />}>
			<DashboardPageSkeleton />
		</DashboardFrame>
	);
}

function DashboardFrame({ children, menu }: { readonly children: ReactNode; readonly menu: ReactNode }) {
	return (
		<div className="flex justify-center text-foreground">
			<div className="relative container mt-5 flex">
				<div className="hidden flex-col py-4 md:mr-4 md:flex md:border-r md:border-border">{menu}</div>

				{children}
			</div>
		</div>
	);
}
