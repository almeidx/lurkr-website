import { Skeleton } from "@heroui/react";

const SKELETON_GUILDS = 8;

/** The list while its servers load: the search box and two rows of servers. */
export function GuildSearchListSkeleton() {
	return (
		<>
			<div className="flex w-full max-w-xl items-center gap-3">
				<Skeleton className="h-12 flex-1 rounded-field" />
				<Skeleton className="size-12 rounded-3xl" />
			</div>

			<div className="grid w-full grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-3">
				{Array.from({ length: SKELETON_GUILDS }, (_, index) => (
					// oxlint-disable-next-line react/no-array-index-key -- a fixed list of placeholders
					<Skeleton className="h-20 rounded-3xl" key={index} />
				))}
			</div>
		</>
	);
}
