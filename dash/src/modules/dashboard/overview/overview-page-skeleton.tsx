import { Chip } from "@heroui/react";
import { typographyVariants } from "@heroui/styles";
import type { ReactNode } from "react";
import { DocsBubble } from "@/components/docs-bubble.tsx";
import { timePeriod } from "@/lib/time-of-day.ts";
import { Greeting } from "@/modules/dashboard/greeting.tsx";
import { ItemStatusSkeleton } from "@/modules/dashboard/overview/item-status-skeleton.tsx";
import { OVERVIEW_ITEM_COUNT } from "@/modules/dashboard/overview/overview-statuses.ts";
import type { User } from "@/modules/session/api-types.ts";

export function OverviewPageSkeleton() {
	return (
		<OverviewFrame>
			{Array.from({ length: OVERVIEW_ITEM_COUNT }, (_, index) => (
				// oxlint-disable-next-line react/no-array-index-key -- a fixed list of placeholders
				<ItemStatusSkeleton key={index} />
			))}
		</OverviewFrame>
	);
}

export function OverviewFrame({ children, user }: OverviewFrameProps) {
	return (
		<div className="mb-4 flex flex-col p-4">
			<div className="flex h-fit gap-5">
				<Greeting heading="h2" user={user}>
					<p className="text-base whitespace-pre-wrap text-muted" suppressHydrationWarning>
						What would you like to configure {timePeriod()}?{"\n"}
						Below you can find a troubleshooting overview to see if any changes are necessary to your server!
					</p>
				</Greeting>
			</div>

			<h3 className={typographyVariants({ type: "h5" }).base({ className: "mt-10 mb-4 flex items-center" })}>
				Configuration Overview
				<DocsBubble
					path="/config-commands/config/troubleshoot"
					tooltip="Learn more about the config troubleshoot system"
				/>
				<Chip className="ml-2" color="danger" variant="primary">
					BETA
				</Chip>
			</h3>

			<p className="text-sm text-muted">Click on the glowing options to find out more!</p>

			<div className="mt-6 flex max-w-6xl flex-wrap gap-x-8 gap-y-6 md:mt-12 md:gap-y-10">{children}</div>
		</div>
	);
}

interface OverviewFrameProps {
	readonly children: ReactNode;
	readonly user?: User | undefined;
}
