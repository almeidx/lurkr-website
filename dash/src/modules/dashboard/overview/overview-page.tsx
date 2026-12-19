import { buttonVariants, linkVariants } from "@heroui/styles";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import TriangleExclamation from "~icons/gravity-ui/triangle-exclamation";
import { Announcement } from "@/components/announcement.tsx";
import { guildOverviewQueryOptions } from "@/modules/dashboard/overview/api.ts";
import { ItemStatus } from "@/modules/dashboard/overview/item-status.tsx";
import { OverviewFrame, OverviewGroup } from "@/modules/dashboard/overview/overview-page-skeleton.tsx";
import { resolveOverviewStatuses } from "@/modules/dashboard/overview/overview-statuses.ts";
import { DASHBOARD_GROUPS, dashboardSection } from "@/modules/dashboard/sections.ts";
import { UnknownGuildOrMissingAccess } from "@/modules/dashboard/unknown-guild.tsx";
import { currentUserQueryOptions } from "@/modules/session/api.ts";

export function OverviewPage({ guildId }: { readonly guildId: string }) {
	const { data: user } = useSuspenseQuery(currentUserQueryOptions());
	const { data: overview } = useSuspenseQuery(guildOverviewQueryOptions(guildId));

	// The token expired since the layout loaded
	if (!user) {
		return <UnknownGuildOrMissingAccess />;
	}

	const statuses = resolveOverviewStatuses(overview);
	const toFix = statuses.filter((status) => status.type === "error" || status.type === "warning");

	return (
		<OverviewFrame
			intro={
				<p className="text-lg">
					{toFix.length === 0
						? "Nothing needs fixing."
						: `${toFix.length} ${toFix.length === 1 ? "thing needs" : "things need"} a look.`}{" "}
					<a
						className={linkVariants().base({ className: "text-lg underline" })}
						href="/docs/config-commands/config/troubleshoot"
						rel="noopener noreferrer"
						target="_blank"
					>
						How to troubleshoot
					</a>
				</p>
			}
			notices={toFix.map(({ description, name, section }) => (
				<Announcement
					action={
						<Link
							aria-label={`Fix it: ${name}`}
							className={buttonVariants({ className: "bg-navy text-paper hover:bg-navy/90" })}
							params={{ guildId }}
							to={dashboardSection(section).to}
						>
							Fix it
						</Link>
					}
					icon={TriangleExclamation}
					key={name}
					title={name}
					tone="warning"
				>
					{description}
				</Announcement>
			))}
			user={user}
		>
			{DASHBOARD_GROUPS.map((group) => {
				const items = statuses.filter((status) => dashboardSection(status.section).group === group);

				return (
					<OverviewGroup
						count={`${items.filter((item) => item.type === "success").length} of ${items.length} on`}
						key={group}
						name={group}
					>
						{items.map((status) => (
							<li key={status.name}>
								<ItemStatus guildId={guildId} status={status} />
							</li>
						))}
					</OverviewGroup>
				);
			})}
		</OverviewFrame>
	);
}
