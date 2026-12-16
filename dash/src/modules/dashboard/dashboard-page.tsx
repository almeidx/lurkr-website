import { Typography } from "@heroui/react";
import { typographyVariants } from "@heroui/styles";
import type { PropsWithChildren } from "react";
import { type DashboardSectionId, dashboardSectionLabel } from "@/modules/dashboard/sections.ts";

export const PAGE_CLASS_NAME = "flex w-full min-w-0 flex-col gap-5 p-4";

/** The page of a section of the dashboard, titled as the section is in the menus. */
export function DashboardPage({ children, description, section }: DashboardPageProps) {
	return (
		<div className={PAGE_CLASS_NAME}>
			<div className="space-y-1">
				<h2 className={typographyVariants({ type: "h3" }).base()}>{dashboardSectionLabel(section)}</h2>

				{description && (
					<Typography color="muted" type="body-sm">
						{description}
					</Typography>
				)}
			</div>

			{children}
		</div>
	);
}

export const PAGE_BODY_CLASS_NAME = "mb-12 flex flex-col gap-4";

/** The sections of a page that is not a settings form, under its title. */
export function DashboardPageBody({ children }: PropsWithChildren) {
	return <div className={PAGE_BODY_CLASS_NAME}>{children}</div>;
}

type DashboardPageProps = PropsWithChildren<{
	readonly description?: string;
	readonly section: DashboardSectionId;
}>;
