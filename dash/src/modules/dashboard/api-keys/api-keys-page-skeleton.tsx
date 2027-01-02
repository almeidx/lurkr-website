import { linkVariants } from "@heroui/styles";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { TableSkeleton } from "@/components/table-skeleton.tsx";
import { DashboardPage, DashboardPageBody } from "@/modules/dashboard/dashboard-page.tsx";
import { Section } from "@/modules/dashboard/section.tsx";

const linkClasses = linkVariants().base();

export function ApiKeysPageSkeleton() {
	return (
		<ApiKeysFrame>
			<TableSkeleton />
		</ApiKeysFrame>
	);
}

/** The page around the list of keys, which needs no data. */
export function ApiKeysFrame({ children }: { readonly children: ReactNode }) {
	return (
		<DashboardPage section="api-keys">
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
