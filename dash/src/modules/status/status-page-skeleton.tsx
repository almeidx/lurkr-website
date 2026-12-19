import { Skeleton } from "@heroui/react";
import type { ReactNode } from "react";
import { PageHeader } from "@/components/page-header.tsx";

export const SHARD_GRID_CLASS_NAME = "grid w-full grid-cols-[repeat(auto-fill,minmax(5.25rem,1fr))] gap-2 sm:gap-3";

const SKELETON_SHARDS = 16;

export function StatusPageSkeleton() {
	return (
		<StatusFrame>
			<ShardsSkeleton />
		</StatusFrame>
	);
}

export function StatusFrame({ children }: { readonly children: ReactNode }) {
	return (
		<main id="content" className="container mx-auto flex flex-col gap-10 px-4 py-12 text-foreground">
			<PageHeader title="Is Lurkr online?">Check if the bot is online or having issues in your server!</PageHeader>

			<div className="flex w-full flex-col gap-10">{children}</div>
		</main>
	);
}

/** The page's sections while the status loads. */
function ShardsSkeleton() {
	return (
		<>
			<div className="grid gap-4 lg:grid-cols-2">
				<Skeleton className="h-62 w-full rounded-3xl" />
				<Skeleton className="h-62 w-full rounded-3xl" />
			</div>

			<div className="flex w-full flex-col gap-4">
				<Skeleton className="h-14 w-56 rounded-lg" />

				<div className={SHARD_GRID_CLASS_NAME}>
					{Array.from({ length: SKELETON_SHARDS }, (_, index) => (
						// oxlint-disable-next-line react/no-array-index-key -- a fixed list of placeholders
						<Skeleton className="h-19 rounded-2xl" key={index} />
					))}
				</div>
			</div>
		</>
	);
}
