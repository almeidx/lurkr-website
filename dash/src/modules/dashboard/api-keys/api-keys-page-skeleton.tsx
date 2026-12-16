import { Skeleton } from "@heroui/react";
import { linkVariants } from "@heroui/styles";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { DashboardPage, DashboardPageBody } from "@/modules/dashboard/dashboard-page.tsx";
import { Section } from "@/modules/dashboard/section.tsx";

const linkClasses = linkVariants().base();

const SKELETON_ROWS = [0, 1, 2];

export function ApiKeysPageSkeleton() {
	return (
		<ApiKeysFrame>
			<div aria-busy className="flex flex-col gap-3">
				{SKELETON_ROWS.map((row) => (
					<Skeleton className="h-10 w-full rounded-xl" key={row} />
				))}
			</div>
		</ApiKeysFrame>
	);
}

/** The page around the list of keys, which needs no data. */
export function ApiKeysFrame({ children }: { readonly children: ReactNode }) {
	return (
		<DashboardPage
			description="API keys that were granted access to this server. Revoking a key's access does not delete the key."
			section="api-keys"
		>
			<DashboardPageBody>
				<Section>
					<p className="text-sm text-muted">
						The server owner and administrators can grant their API keys access to this server from their{" "}
						<Link className={linkClasses} to="/profile">
							profile
						</Link>
						. Learn more about the{" "}
						<a className={linkClasses} href="/docs/api">
							API
						</a>
						.
					</p>

					{children}
				</Section>
			</DashboardPageBody>
		</DashboardPage>
	);
}
