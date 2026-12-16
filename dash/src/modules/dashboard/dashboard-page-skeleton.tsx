import { Skeleton } from "@heroui/react";
import { PAGE_CLASS_NAME } from "@/modules/dashboard/dashboard-page.tsx";
import { Section } from "@/modules/dashboard/section.tsx";

const SECTIONS = [3, 2, 4];

/** A settings page while its settings load: the title, the save button and a few section cards. */
export function DashboardPageSkeleton() {
	return (
		// The navigation progress bar announces the loading page
		<div aria-busy className={PAGE_CLASS_NAME}>
			<div className="space-y-2">
				<Skeleton className="h-8 w-48 rounded-lg" />
				<Skeleton className="h-4 w-80 max-w-full rounded-lg" />
			</div>

			<Skeleton className="h-10 w-40 rounded-full" />

			{SECTIONS.map((rows, section) => (
				// oxlint-disable-next-line react/no-array-index-key -- a fixed list of placeholders
				<Section key={section}>
					<Skeleton className="h-6 w-56 rounded-lg" />
					{Array.from({ length: rows }, (_, row) => (
						// oxlint-disable-next-line react/no-array-index-key -- a fixed list of placeholders
						<Skeleton className="h-10 w-full max-w-3xl rounded-xl" key={row} />
					))}
				</Section>
			))}
		</div>
	);
}
