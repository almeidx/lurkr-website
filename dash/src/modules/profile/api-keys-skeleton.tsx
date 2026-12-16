import { Skeleton } from "@heroui/react";
import { linkVariants } from "@heroui/styles";
import type { ReactNode } from "react";
import Key from "~icons/gravity-ui/key";
import { SectionHeader } from "@/modules/profile/section.tsx";

// The table's header and two keys
const SKELETON_ROWS = 3;
const linkClasses = linkVariants().base();

export function ApiKeysSkeleton() {
	return (
		<>
			<ApiKeysHeader action={<Skeleton className="h-8 w-32 rounded-full" />} />

			<div className="space-y-2">
				{Array.from({ length: SKELETON_ROWS }, (_, row) => (
					// oxlint-disable-next-line react/no-array-index-key -- a fixed list of placeholders
					<Skeleton className="h-10 w-full rounded-xl" key={row} />
				))}
			</div>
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
