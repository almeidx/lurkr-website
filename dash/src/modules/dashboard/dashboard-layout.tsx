import { useSuspenseQuery } from "@tanstack/react-query";
import { Outlet } from "@tanstack/react-router";
import { guildMetadataQueryOptions } from "@/modules/dashboard/api.ts";
import { DashboardFrame } from "@/modules/dashboard/dashboard-layout-skeleton.tsx";
import { DashboardMenu } from "@/modules/dashboard/dashboard-menu.tsx";

/** A guild's dashboard: its menu beside the page of the section that is open. */
export function DashboardLayout({ guildId }: { readonly guildId: string }) {
	const { data: guild } = useSuspenseQuery(guildMetadataQueryOptions(guildId));

	return (
		<DashboardFrame menu={<DashboardMenu guild={guild} />}>
			<Outlet />
		</DashboardFrame>
	);
}
