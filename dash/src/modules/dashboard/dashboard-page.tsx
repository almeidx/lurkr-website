import type { PropsWithChildren } from "react";
import { CutHeading } from "@/components/cut-text.tsx";
import { dashboardSection, type DashboardSectionId } from "@/modules/dashboard/sections.ts";

export const PAGE_CLASS_NAME = "flex w-full min-w-0 flex-col gap-6";

/** The page of a section of the dashboard, titled as the section is in the menus. */
export function DashboardPage({ children, description, section }: DashboardPageProps) {
	return (
		<main id="content" className={PAGE_CLASS_NAME}>
			<div className="flex flex-col items-start gap-3">
				<CutHeading as="h1" isCompact size={1}>
					{dashboardSection(section).label}
				</CutHeading>

				{description && <p className="text-lg">{description}</p>}
			</div>

			{children}
		</main>
	);
}

export const PAGE_BODY_CLASS_NAME = "flex flex-col gap-4";

/** The sections of a page that is not a settings form, under its title. */
export function DashboardPageBody({ children }: PropsWithChildren) {
	return <div className={PAGE_BODY_CLASS_NAME}>{children}</div>;
}

type DashboardPageProps = PropsWithChildren<{
	readonly description?: string;
	readonly section: DashboardSectionId;
}>;
