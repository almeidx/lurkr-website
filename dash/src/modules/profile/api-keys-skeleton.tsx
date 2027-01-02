import { Skeleton } from "@heroui/react";
import { linkVariants } from "@heroui/styles";
import type { ReactNode } from "react";
import Key from "~icons/gravity-ui/key";
import { TableSkeleton } from "@/components/table-skeleton.tsx";
import { SectionHeader } from "@/modules/profile/section.tsx";

const linkClasses = linkVariants().base();

export function ApiKeysSkeleton() {
	return (
		<>
			<ApiKeysHeader action={<Skeleton className="h-9 w-30 rounded-full md:h-8" />} />

			<TableSkeleton />
		</>
	);
}

export function ApiKeysHeader({ action }: { readonly action: ReactNode }) {
	return (
		<SectionHeader
			action={action}
			description={
				<>
					Overview of all registered API keys. Learn more about the API{" "}
					{/* oxlint-disable-next-line jsx-a11y/anchor-ambiguous-text -- the sentence around it gives the context */}
					<a className={linkClasses} href="/docs/api">
						here
					</a>
					.
				</>
			}
			icon={Key}
			title="API Keys"
		/>
	);
}
