import { Skeleton } from "@heroui/react";
import type { ReactNode } from "react";
import { PageHeader } from "@/components/page-header.tsx";

export const SHARD_GRID_CLASS_NAME = "grid w-full grid-cols-[repeat(auto-fill,minmax(4rem,1fr))] gap-2 sm:gap-3";

const SKELETON_SHARDS = 16;

export function StatusPageSkeleton() {
	return (
		<StatusLayout>
			<ShardsSkeleton />
		</StatusLayout>
	);
}

export function StatusLayout({ children }: { readonly children: ReactNode }) {
	return (
		<div className="mx-auto flex w-full max-w-4xl flex-col items-center justify-center gap-10 px-4 py-12 text-foreground">
			<PageHeader title="Bot Status">Check if the bot is online or having issues in your server!</PageHeader>

			<div className="flex w-full flex-col items-center gap-8">{children}</div>
		</div>
	);
}

/** The page's sections while the status loads. */
function ShardsSkeleton() {
	return (
		<>
			<Skeleton className="h-62 w-full rounded-3xl sm:h-50" />
			<Skeleton className="h-45 w-full rounded-3xl" />

			<div className="flex w-full flex-col gap-4">
				<Skeleton className="h-7 w-28 rounded-lg" />

				<div className={SHARD_GRID_CLASS_NAME}>
					{Array.from({ length: SKELETON_SHARDS }, (_, index) => (
						// oxlint-disable-next-line react/no-array-index-key -- a fixed list of placeholders
						<Skeleton className="h-14 rounded-lg" key={index} />
					))}
				</div>
			</div>
		</>
	);
}
