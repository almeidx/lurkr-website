import { useSuspenseQuery } from "@tanstack/react-query";
import { guildOverviewQueryOptions } from "@/modules/dashboard/overview/api.ts";
import { ItemStatus } from "@/modules/dashboard/overview/item-status.tsx";
import { OverviewFrame } from "@/modules/dashboard/overview/overview-page-skeleton.tsx";
import { resolveOverviewStatuses } from "@/modules/dashboard/overview/overview-statuses.ts";
import { UnknownGuildOrMissingAccess } from "@/modules/dashboard/unknown-guild.tsx";
import { currentUserQueryOptions } from "@/modules/session/api.ts";

export function OverviewPage({ guildId }: { readonly guildId: string }) {
	const { data: user } = useSuspenseQuery(currentUserQueryOptions());
	const { data: overview } = useSuspenseQuery(guildOverviewQueryOptions(guildId));

	// The token expired since the layout loaded
	if (!user) {
		return <UnknownGuildOrMissingAccess />;
	}

	return (
		<OverviewFrame user={user}>
			{resolveOverviewStatuses(overview).map((status) => (
				<ItemStatus key={status.name} status={status} />
			))}
		</OverviewFrame>
	);
}
